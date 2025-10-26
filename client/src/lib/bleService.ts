/**
 * BLE Service for Vital Watch
 * Handles real-time monitoring and data storage
 */

import { VitalWatchDevice, scanForDevices, connectDevice, readBattery } from './bleVitalWatch';
import { trpc } from './trpc';

export class BLEMonitoringService {
  private device: VitalWatchDevice | null = null;
  private isMonitoring: boolean = false;
  private monitoringInterval: number | null = null;
  private onDataCallback?: (data: any) => void;

  constructor(private deviceId: number, private patientId: number) {}

  async start(onData?: (data: any) => void) {
    if (this.isMonitoring) {
      console.log('Already monitoring');
      return;
    }

    this.onDataCallback = onData;

    try {
      // Scan and connect to the device
      const bluetoothDevice = await scanForDevices();
      this.device = await connectDevice(bluetoothDevice);
      
      if (!this.device) {
        throw new Error('Failed to connect to device');
      }

      console.log('Connected to Vital Watch:', this.device.device.name);

      // Start listening to notifications
      if (this.device.rxCharacteristic) {
        await this.device.rxCharacteristic.startNotifications();
        this.device.rxCharacteristic.addEventListener('characteristicvaluechanged', (event: any) => {
          const value = event.target.value;
          this.parseAndHandleData(value);
        });
      }

      this.isMonitoring = true;

      // Poll battery status every 5 minutes
      this.monitoringInterval = window.setInterval(async () => {
        if (this.device) {
          const battery = await readBattery(this.device);
          console.log('Battery level:', battery);
          // Update device battery in database
          this.updateDeviceBattery(battery);
        }
      }, 5 * 60 * 1000); // 5 minutes

      console.log('Monitoring started');
    } catch (error) {
      console.error('Failed to start monitoring:', error);
      this.isMonitoring = false;
      throw error;
    }
  }

  async stop() {
    if (!this.isMonitoring) return;

    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }

    if (this.device?.device) {
      try {
        await this.device.device.gatt?.disconnect();
        console.log('Disconnected from device');
      } catch (error) {
        console.error('Error disconnecting:', error);
      }
    }

    this.device = null;
    this.isMonitoring = false;
  }

  private parseAndHandleData(value: DataView) {
    // Parse the 16-byte packet according to Vital Watch protocol
    // Packet structure: [CMD, DATA0-13, CRC]
    const cmd = value.getUint8(0);
    const data: any = {};

    // Parse based on command type
    // Real-time data typically comes with specific command codes
    // For now, we'll extract common vitals from the data bytes
    
    // Example parsing (adjust based on actual protocol)
    if (cmd === 0x09) { // Real-time step data
      data.steps = value.getUint16(1, true);
      data.heartRate = value.getUint8(3);
      data.spO2 = value.getUint8(4);
      data.temperature = value.getUint16(5, true) / 10; // Temperature in 0.1°C
      data.bloodPressureSystolic = value.getUint8(7);
      data.bloodPressureDiastolic = value.getUint8(8);
      data.batteryLevel = value.getUint8(9);
    }

    console.log('Parsed vital data:', data);
    this.handleVitalData(data);
  }

  private async handleVitalData(data: any) {
    console.log('Received vital data:', data);

    // Call the callback if provided
    if (this.onDataCallback) {
      this.onDataCallback(data);
    }

    // Store vitals in database
    try {
      // Heart Rate
      if (data.heartRate) {
        await this.storeVital('heartRate', data.heartRate.toString(), data.batteryLevel);
      }

      // Blood Pressure
      if (data.bloodPressureSystolic && data.bloodPressureDiastolic) {
        await this.storeVital(
          'bloodPressure',
          `${data.bloodPressureSystolic}/${data.bloodPressureDiastolic}`,
          data.batteryLevel
        );
      }

      // Temperature
      if (data.temperature) {
        await this.storeVital('temperature', data.temperature.toString(), data.batteryLevel);
      }

      // SpO2
      if (data.spO2) {
        await this.storeVital('spO2', data.spO2.toString(), data.batteryLevel);
      }

      console.log('Vitals stored successfully');
    } catch (error) {
      console.error('Failed to store vitals:', error);
    }
  }

  private async storeVital(vitalType: string, value: string, batteryLevel?: number) {
    // This would be called via tRPC mutation
    // For now, we'll use window.fetch to call the API directly
    try {
      const response = await fetch('/api/trpc/vitals.create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          patientId: this.patientId,
          deviceId: this.deviceId,
          vitalType,
          value,
          deviceBattery: batteryLevel,
          timestamp: new Date().toISOString(),
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to store vital');
      }
    } catch (error) {
      console.error(`Failed to store ${vitalType}:`, error);
      throw error;
    }
  }

  private async updateDeviceBattery(batteryLevel: number) {
    try {
      await fetch('/api/trpc/devices.updateBattery', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          deviceId: this.deviceId,
          batteryLevel,
        }),
      });
    } catch (error) {
      console.error('Failed to update device battery:', error);
    }
  }

  isActive(): boolean {
    return this.isMonitoring;
  }

  getDevice(): VitalWatchDevice | null {
    return this.device;
  }
}

// Global service manager
class BLEServiceManager {
  private services: Map<number, BLEMonitoringService> = new Map();

  startMonitoring(deviceId: number, patientId: number, onData?: (data: any) => void): BLEMonitoringService {
    // Stop existing service for this device if any
    this.stopMonitoring(deviceId);

    const service = new BLEMonitoringService(deviceId, patientId);
    this.services.set(deviceId, service);
    
    service.start(onData).catch(error => {
      console.error('Failed to start monitoring:', error);
      this.services.delete(deviceId);
    });

    return service;
  }

  stopMonitoring(deviceId: number) {
    const service = this.services.get(deviceId);
    if (service) {
      service.stop();
      this.services.delete(deviceId);
    }
  }

  stopAll() {
    this.services.forEach(service => service.stop());
    this.services.clear();
  }

  getService(deviceId: number): BLEMonitoringService | undefined {
    return this.services.get(deviceId);
  }

  getAllServices(): BLEMonitoringService[] {
    return Array.from(this.services.values());
  }
}

export const bleServiceManager = new BLEServiceManager();

