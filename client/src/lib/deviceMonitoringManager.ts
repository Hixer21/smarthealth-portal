/**
 * Device Monitoring Manager
 * Automatically manages BLE monitoring for devices assigned to patients
 */

import { BLEMonitoringService } from './bleService';

class DeviceMonitoringManager {
  private activeMonitors: Map<number, BLEMonitoringService> = new Map();

  /**
   * Start monitoring a device for a patient
   */
  async startMonitoring(deviceId: number, patientId: number, onData?: (data: any) => void) {
    // Check if already monitoring
    if (this.activeMonitors.has(deviceId)) {
      console.log(`Device ${deviceId} is already being monitored`);
      return this.activeMonitors.get(deviceId);
    }

    try {
      const monitor = new BLEMonitoringService(deviceId, patientId);
      await monitor.start(onData);
      this.activeMonitors.set(deviceId, monitor);
      console.log(`Started monitoring device ${deviceId} for patient ${patientId}`);
      return monitor;
    } catch (error) {
      console.error(`Failed to start monitoring device ${deviceId}:`, error);
      throw error;
    }
  }

  /**
   * Stop monitoring a device
   */
  async stopMonitoring(deviceId: number) {
    const monitor = this.activeMonitors.get(deviceId);
    if (monitor) {
      await monitor.stop();
      this.activeMonitors.delete(deviceId);
      console.log(`Stopped monitoring device ${deviceId}`);
    }
  }

  /**
   * Stop all monitoring
   */
  async stopAll() {
    const promises = Array.from(this.activeMonitors.keys()).map(deviceId => 
      this.stopMonitoring(deviceId)
    );
    await Promise.all(promises);
    console.log('Stopped all device monitoring');
  }

  /**
   * Get active monitor for a device
   */
  getMonitor(deviceId: number): BLEMonitoringService | undefined {
    return this.activeMonitors.get(deviceId);
  }

  /**
   * Check if a device is being monitored
   */
  isMonitoring(deviceId: number): boolean {
    return this.activeMonitors.has(deviceId);
  }

  /**
   * Get all active device IDs
   */
  getActiveDeviceIds(): number[] {
    return Array.from(this.activeMonitors.keys());
  }
}

// Singleton instance
export const deviceMonitoringManager = new DeviceMonitoringManager();

