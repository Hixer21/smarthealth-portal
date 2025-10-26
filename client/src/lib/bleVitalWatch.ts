/**
 * Vital Watch BLE Communication Library
 * Based on VitalWatchBLEProtocols.pdf
 * 
 * Service UUID: 0xFFF0
 * TX UUID: 0xFFF6 (Phone sends to device, 16 bytes)
 * RX UUID: 0xFFF7 (Device sends to phone, 16 bytes)
 */

const SERVICE_UUID = 0xfff0;
const TX_CHARACTERISTIC_UUID = 0xfff6; // Write to device
const RX_CHARACTERISTIC_UUID = 0xfff7; // Read from device

// Command codes from the protocol
export const COMMANDS = {
  SET_TIME: 0x01,
  GET_TIME: 0x41,
  SET_USER_INFO: 0x02,
  GET_USER_INFO: 0x42,
  SET_BASIC_PARAMS: 0x03,
  GET_BASIC_PARAMS: 0x04,
  REAL_TIME_STEP: 0x09,
  SET_GOAL: 0x0b,
  GET_GOAL: 0x4b,
  READ_BATTERY: 0x13,
  READ_MAC: 0x22,
  READ_VERSION: 0x27,
  FACTORY_RESET: 0x12,
  MCU_RESET: 0x2e,
  SET_AUTO_HR_PERIOD: 0x2a,
  GET_AUTO_HR_PERIOD: 0x2b,
  START_ECG: 0x90, // Trigger ECG measurement
};

export interface VitalWatchDevice {
  device: BluetoothDevice;
  server?: BluetoothRemoteGATTServer;
  service?: BluetoothRemoteGATTService;
  txCharacteristic?: BluetoothRemoteGATTCharacteristic;
  rxCharacteristic?: BluetoothRemoteGATTCharacteristic;
}

export interface VitalData {
  heartRate?: number;
  bloodPressureSystolic?: number;
  bloodPressureDiastolic?: number;
  temperature?: number;
  spO2?: number;
  steps?: number;
  calories?: number;
  distance?: number;
  battery?: number;
}

/**
 * Calculate CRC checksum for a 16-byte packet
 * CRC = sum of first 15 bytes & 0xFF
 */
function calculateCRC(data: Uint8Array): number {
  let sum = 0;
  for (let i = 0; i < 15; i++) {
    sum += data[i];
  }
  return sum & 0xff;
}

/**
 * Create a 16-byte command packet
 */
function createPacket(command: number, payload: number[] = []): Uint8Array {
  const packet = new Uint8Array(16);
  packet[0] = command;
  
  // Fill payload (max 14 bytes)
  for (let i = 0; i < Math.min(payload.length, 14); i++) {
    packet[i + 1] = payload[i];
  }
  
  // Calculate and set CRC
  packet[15] = calculateCRC(packet);
  
  return packet;
}

/**
 * Verify CRC of received packet
 */
function verifyCRC(data: Uint8Array): boolean {
  if (data.length !== 16) return false;
  const expectedCRC = calculateCRC(data);
  return data[15] === expectedCRC;
}

/**
 * Scan for Vital Watch devices
 */
export async function scanForDevices(): Promise<BluetoothDevice> {
  // Check if Web Bluetooth API is available
  if (!navigator.bluetooth) {
    const errorMsg = `Web Bluetooth API is not available. 
    
Possible reasons:
    • Browser not supported (use Chrome, Edge, or Opera)
    • Not using HTTPS connection
    • Browser flags not enabled
    
Supported browsers:
    ✓ Chrome 56+ (Windows, macOS, Linux, Android)
    ✓ Edge 79+ (Windows, macOS)
    ✓ Opera 43+ (Windows, macOS, Linux, Android)
    ✗ Firefox (not supported)
    ✗ Safari/iOS (not supported)`;
    throw new Error(errorMsg);
  }

  console.log('Web Bluetooth API is available');
  console.log('Starting device scan...');

  try {
    const device = await navigator.bluetooth.requestDevice({
      filters: [
        { namePrefix: 'HME' }, // Vital Watch devices start with "HME"
        { services: [SERVICE_UUID] }
      ],
      optionalServices: [SERVICE_UUID]
    });

    console.log('Device selected:', device.name, device.id);
    return device;
  } catch (error: any) {
    console.error('Error scanning for devices:', error);
    
    // Provide user-friendly error messages
    if (error.name === 'NotFoundError') {
      throw new Error('No Bluetooth devices found. Make sure your device is in pairing mode and nearby.');
    } else if (error.name === 'SecurityError') {
      throw new Error('Bluetooth access denied. Please check your browser permissions.');
    } else if (error.message?.includes('User cancelled')) {
      throw new Error('Device selection cancelled by user.');
    } else {
      throw new Error(`Bluetooth scan failed: ${error.message || 'Unknown error'}`);
    }
  }
}

/**
 * Connect to a Vital Watch device
 */
export async function connectDevice(device: BluetoothDevice): Promise<VitalWatchDevice> {
  try {
    console.log('Connecting to device:', device.name);
    
    const server = await device.gatt?.connect();
    if (!server) {
      throw new Error('Failed to connect to GATT server');
    }

    console.log('Getting service...');
    const service = await server.getPrimaryService(SERVICE_UUID);
    
    console.log('Getting characteristics...');
    const txCharacteristic = await service.getCharacteristic(TX_CHARACTERISTIC_UUID);
    const rxCharacteristic = await service.getCharacteristic(RX_CHARACTERISTIC_UUID);

    const vitalDevice: VitalWatchDevice = {
      device,
      server,
      service,
      txCharacteristic,
      rxCharacteristic,
    };

    console.log('Device connected successfully');
    return vitalDevice;
  } catch (error) {
    console.error('Error connecting to device:', error);
    throw error;
  }
}

/**
 * Disconnect from device
 */
export function disconnectDevice(vitalDevice: VitalWatchDevice): void {
  if (vitalDevice.server?.connected) {
    vitalDevice.server.disconnect();
  }
}

/**
 * Send command and wait for response
 */
async function sendCommand(
  vitalDevice: VitalWatchDevice,
  command: number,
  payload: number[] = []
): Promise<Uint8Array> {
  if (!vitalDevice.txCharacteristic || !vitalDevice.rxCharacteristic) {
    throw new Error('Device not properly connected');
  }

  const packet = createPacket(command, payload);
  
  // Set up notification listener for response
  const responsePromise = new Promise<Uint8Array>((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error('Command timeout'));
    }, 5000);

    const handleNotification = (event: Event) => {
      clearTimeout(timeout);
      const value = (event.target as BluetoothRemoteGATTCharacteristic).value;
      if (value) {
        const data = new Uint8Array(value.buffer);
        if (verifyCRC(data)) {
          resolve(data);
        } else {
          reject(new Error('CRC verification failed'));
        }
      }
      vitalDevice.rxCharacteristic?.removeEventListener('characteristicvaluechanged', handleNotification);
    };

    vitalDevice.rxCharacteristic?.addEventListener('characteristicvaluechanged', handleNotification);
  });

  // Start notifications
  await vitalDevice.rxCharacteristic.startNotifications();
  
  // Send command
  await vitalDevice.txCharacteristic.writeValue(packet.buffer as ArrayBuffer);
  
  // Wait for response
  return await responsePromise;
}

/**
 * Read battery level
 */
export async function readBattery(vitalDevice: VitalWatchDevice): Promise<number> {
  const response = await sendCommand(vitalDevice, COMMANDS.READ_BATTERY, [0x99]);
  
  // Battery level is in byte 1 (0-100)
  return response[1];
}

/**
 * Read MAC address
 */
export async function readMacAddress(vitalDevice: VitalWatchDevice): Promise<string> {
  const response = await sendCommand(vitalDevice, COMMANDS.READ_MAC);
  
  // MAC address is in bytes 1-6
  const mac = Array.from(response.slice(1, 7))
    .map(b => b.toString(16).padStart(2, '0').toUpperCase())
    .join(':');
  
  return mac;
}

/**
 * Read firmware version
 */
export async function readVersion(vitalDevice: VitalWatchDevice): Promise<string> {
  const response = await sendCommand(vitalDevice, COMMANDS.READ_VERSION);
  
  // Version is in bytes 1-4 (BCD format)
  const version = `${response[1].toString(16)}.${response[2].toString(16)}.${response[3].toString(16)}.${response[4].toString(16)}`;
  
  return version;
}

/**
 * Set current time on device
 */
export async function setTime(vitalDevice: VitalWatchDevice, date: Date = new Date()): Promise<void> {
  // Convert to BCD format
  const toBCD = (n: number) => parseInt(n.toString().padStart(2, '0'), 16);
  
  const payload = [
    toBCD(date.getFullYear() % 100), // Year (last 2 digits)
    toBCD(date.getMonth() + 1),      // Month
    toBCD(date.getDate()),           // Day
    toBCD(date.getHours()),          // Hours
    toBCD(date.getMinutes()),        // Minutes
    toBCD(date.getSeconds()),        // Seconds
    0, 0, 0, 0, 0, 0, 0, 0
  ];
  
  await sendCommand(vitalDevice, COMMANDS.SET_TIME, payload);
}

/**
 * Trigger ECG measurement
 * The device will start ECG measurement and send back ECG data
 */
export async function startECG(
  vitalDevice: VitalWatchDevice,
  onECGData: (ecgData: number[]) => void,
  onComplete: () => void
): Promise<void> {
  if (!vitalDevice.rxCharacteristic) {
    throw new Error('Device not properly connected');
  }

  // Storage for ECG data packets
  const ecgDataPoints: number[] = [];
  let isReceivingECG = false;

  // Listen for ECG data
  const handleECGData = (event: any) => {
    const value = event.target.value as DataView;
    const cmd = value.getUint8(0);

    // Check if this is ECG data response (0x90 or related)
    if (cmd === 0x90 || cmd === 0x91) {
      isReceivingECG = true;
      
      // Extract ECG data points from the packet
      // Assuming each packet contains multiple ECG samples
      for (let i = 1; i < 15; i += 2) {
        const dataPoint = value.getInt16(i, true); // Little endian
        if (dataPoint !== 0) {
          ecgDataPoints.push(dataPoint);
        }
      }

      // Call the callback with current data
      onECGData([...ecgDataPoints]);
    } else if (isReceivingECG && cmd !== 0x90 && cmd !== 0x91) {
      // ECG measurement complete
      isReceivingECG = false;
      vitalDevice.rxCharacteristic?.removeEventListener('characteristicvaluechanged', handleECGData);
      onComplete();
    }
  };

  // Start listening
  await vitalDevice.rxCharacteristic.startNotifications();
  vitalDevice.rxCharacteristic.addEventListener('characteristicvaluechanged', handleECGData);

  // Send START_ECG command
  await sendCommand(vitalDevice, COMMANDS.START_ECG);
  console.log('ECG measurement started');
}

/**
 * Enable real-time vital signs monitoring
 * Returns a callback to stop monitoring
 */
export async function startRealTimeMonitoring(
  vitalDevice: VitalWatchDevice,
  onData: (data: VitalData) => void
): Promise<() => void> {
  if (!vitalDevice.rxCharacteristic) {
    throw new Error('Device not properly connected');
  }

  const handleNotification = (event: Event) => {
    const value = (event.target as BluetoothRemoteGATTCharacteristic).value;
    if (!value) return;
    
    const data = new Uint8Array(value.buffer);
    
    // Check if this is a real-time data packet (command 0x09)
    if (data[0] === COMMANDS.REAL_TIME_STEP && verifyCRC(data)) {
      const vitalData: VitalData = {};
      
      // Parse real-time data according to protocol
      // Steps (4 bytes, little-endian)
      vitalData.steps = data[1] | (data[2] << 8) | (data[3] << 16) | (data[4] << 24);
      
      // Calories (4 bytes, little-endian) - divide by 100
      const caloriesRaw = data[5] | (data[6] << 8) | (data[7] << 16) | (data[8] << 24);
      vitalData.calories = caloriesRaw / 100;
      
      // Distance (4 bytes, little-endian) - divide by 100
      const distanceRaw = data[9] | (data[10] << 8) | (data[11] << 16) | (data[12] << 24);
      vitalData.distance = distanceRaw / 100;
      
      // Heart rate (1 byte)
      if (data.length > 20) {
        vitalData.heartRate = data[21];
      }
      
      // Temperature (2 bytes) - divide by 10
      if (data.length > 22) {
        const tempRaw = data[22] | (data[23] << 8);
        vitalData.temperature = tempRaw / 10;
      }
      
      onData(vitalData);
    }
  };

  // Start notifications
  await vitalDevice.rxCharacteristic.startNotifications();
  vitalDevice.rxCharacteristic.addEventListener('characteristicvaluechanged', handleNotification);
  
  // Send command to enable real-time step counting and temperature
  await sendCommand(vitalDevice, COMMANDS.REAL_TIME_STEP, [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  
  // Return stop function
  return () => {
    vitalDevice.rxCharacteristic?.removeEventListener('characteristicvaluechanged', handleNotification);
    sendCommand(vitalDevice, COMMANDS.REAL_TIME_STEP, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]).catch(console.error);
  };
}

/**
 * Read user information from device
 */
export async function getUserInfo(vitalDevice: VitalWatchDevice): Promise<{
  gender: number;
  age: number;
  height: number;
  weight: number;
  stepLength: number;
  deviceId: string;
}> {
  const response = await sendCommand(vitalDevice, COMMANDS.GET_USER_INFO);
  
  return {
    gender: response[1], // 0 = female, 1 = male
    age: response[2],
    height: response[3],
    weight: response[4],
    stepLength: response[5],
    deviceId: Array.from(response.slice(6, 12))
      .map(b => b.toString(16).padStart(2, '0').toUpperCase())
      .join(''),
  };
}

/**
 * Set user information on device
 */
export async function setUserInfo(
  vitalDevice: VitalWatchDevice,
  info: {
    gender: number; // 0 = female, 1 = male
    age: number;
    height: number;
    weight: number;
    stepLength: number;
  }
): Promise<void> {
  const payload = [
    info.gender,
    info.age,
    info.height,
    info.weight,
    info.stepLength,
    0, 0, 0, 0, 0, 0, 0, 0, 0
  ];
  
  await sendCommand(vitalDevice, COMMANDS.SET_USER_INFO, payload);
}

