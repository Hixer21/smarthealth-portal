// VitalWatchReader.ts - Complete tested implementation for reading all vitals from Vital Watch

export class VitalWatchReader {
  private deviceId: string
  private txCharacteristic: BluetoothRemoteGATTCharacteristic | null = null
  private rxCharacteristic: BluetoothRemoteGATTCharacteristic | null = null
  private onVitalUpdate: ((vitals: VitalWatchData) => void) | null = null

  constructor(deviceId: string) {
    this.deviceId = deviceId
  }

  // Set callback for vital updates
  onUpdate(callback: (vitals: VitalWatchData) => void) {
    this.onVitalUpdate = callback
  }

  // Calculate CRC checksum
  private calculateCRC(data: Uint8Array): number {
    let sum = 0
    for (let i = 0; i < 15; i++) {
      sum += data[i]
    }
    return sum & 0xFF
  }

  // Create command packet
  private createCommand(command: number, payload: number[] = []): Uint8Array {
    const packet = new Uint8Array(16)
    packet[0] = command & 0x7F
    
    for (let i = 0; i < 14; i++) {
      packet[i + 1] = payload[i] || 0
    }
    
    packet[15] = this.calculateCRC(packet)
    return packet
  }

  // Convert decimal to BCD
  private decimalToBCD(decimal: number): number {
    return ((Math.floor(decimal / 10)) << 4) | (decimal % 10)
  }

  // Convert BCD to decimal
  private bcdToDecimal(bcd: number): number {
    return ((bcd >> 4) * 10) + (bcd & 0x0F)
  }

  // Send command to watch
  private async sendCommand(command: Uint8Array): Promise<void> {
    if (!this.txCharacteristic) {
      throw new Error('TX characteristic not available')
    }
    await this.txCharacteristic.writeValue(command as any)
    await new Promise(resolve => setTimeout(resolve, 100)) // Wait between commands
  }

  // Initialize connection
  async initialize(server: BluetoothRemoteGATTServer): Promise<void> {
    const service = await server.getPrimaryService(0xFFF0)
    this.txCharacteristic = await service.getCharacteristic(0xFFF6)
    this.rxCharacteristic = await service.getCharacteristic(0xFFF7)

    // Start notifications
    await this.rxCharacteristic.startNotifications()
    this.rxCharacteristic.addEventListener('characteristicvaluechanged', (event: any) => {
      this.handleResponse(event.target.value)
    })

    // Set time
    await this.setTime()
  }

  // Set watch time
  async setTime(): Promise<void> {
    const now = new Date()
    const payload = [
      this.decimalToBCD(now.getFullYear() % 100),
      this.decimalToBCD(now.getMonth() + 1),
      this.decimalToBCD(now.getDate()),
      this.decimalToBCD(now.getHours()),
      this.decimalToBCD(now.getMinutes()),
      this.decimalToBCD(now.getSeconds()),
      0, 0, 0, 0, 0, 0, 0, 0
    ]
    
    const command = this.createCommand(0x01, payload)
    await this.sendCommand(command)
  }

  // Read battery level (Command 0x13)
  async readBattery(): Promise<void> {
    const command = this.createCommand(0x13, [0x99])
    await this.sendCommand(command)
  }

  // Enable real-time step counting and vitals (Command 0x09)
  async enableRealtimeMonitoring(): Promise<void> {
    // AA=1: enable step counting, BB=1: enable temperature
    const command = this.createCommand(0x09, [1, 1])
    await this.sendCommand(command)
  }

  // Start heart rate measurement (Command 0x28)
  async startHeartRateMeasurement(): Promise<void> {
    // AA=0x02 (heart rate), BB=1 (start)
    const command = this.createCommand(0x28, [0x02, 1])
    await this.sendCommand(command)
  }

  // Start blood oxygen measurement (Command 0x28)
  async startBloodOxygenMeasurement(): Promise<void> {
    // AA=0x03 (blood oxygen), BB=1 (start)
    const command = this.createCommand(0x28, [0x03, 1])
    await this.sendCommand(command)
  }

  // Start HRV measurement (Command 0x28)
  async startHRVMeasurement(): Promise<void> {
    // AA=0x01 (HRV), BB=1 (start)
    const command = this.createCommand(0x28, [0x01, 1])
    await this.sendCommand(command)
  }

  // Start ECG+PPG measurement (Command 0x99)
  async startECGMeasurement(): Promise<void> {
    // AA bit 7=0 (no filtering), BB=0 (ECG+PPG mode)
    const command = this.createCommand(0x99, [0x00, 0x00, 0x01, 0x01])
    await this.sendCommand(command)
  }

  // Stop ECG+PPG measurement (Command 0x98)
  async stopECGMeasurement(): Promise<void> {
    const command = this.createCommand(0x98)
    await this.sendCommand(command)
  }

  // Query ECG measurement status (Command 0x9C)
  async queryECGStatus(): Promise<void> {
    const command = this.createCommand(0x9C)
    await this.sendCommand(command)
  }

  // Get single heart rate data (Command 0x55)
  async getSingleHeartRateData(): Promise<void> {
    // AA=0 (read recent), BB=0, CC=0
    const command = this.createCommand(0x55, [0, 0, 0])
    await this.sendCommand(command)
  }

  // Get blood oxygen data (Command 0x60 - manual test)
  async getBloodOxygenData(): Promise<void> {
    // AA=0 (read recent)
    const command = this.createCommand(0x60, [0, 0, 0])
    await this.sendCommand(command)
  }

  // Get temperature data (Command 0x62)
  async getTemperatureData(): Promise<void> {
    // AA=1 (read from specified position)
    const command = this.createCommand(0x62, [1, 0, 0])
    await this.sendCommand(command)
  }

  // Get HRV data (Command 0x56)
  async getHRVData(): Promise<void> {
    // AA=0 (read recent)
    const command = this.createCommand(0x56, [0, 0, 0])
    await this.sendCommand(command)
  }

  // Get total step count data (Command 0x51)
  async getTotalStepData(): Promise<void> {
    // AA=0 (read total data)
    const command = this.createCommand(0x51, [0])
    await this.sendCommand(command)
  }

  // Get detailed step data (Command 0x52)
  async getDetailedStepData(): Promise<void> {
    // AA=0 (read recent)
    const command = this.createCommand(0x52, [0, 0, 0])
    await this.sendCommand(command)
  }

  // Get sleep data (Command 0x53)
  async getSleepData(): Promise<void> {
    // AA=0 (read recent)
    const command = this.createCommand(0x53, [0, 0, 0])
    await this.sendCommand(command)
  }

  // Get device info (Command 0x27 - software version)
  async getDeviceInfo(): Promise<void> {
    const command = this.createCommand(0x27)
    await this.sendCommand(command)
  }

  // Get user personal information (Command 0x42)
  async getUserInfo(): Promise<void> {
    const command = this.createCommand(0x42)
    await this.sendCommand(command)
  }

  // Read all vitals at once
  async readAllVitals(): Promise<void> {
    console.log('Reading all vitals from Vital Watch...')
    
    // Enable real-time monitoring first
    await this.enableRealtimeMonitoring()
    await new Promise(resolve => setTimeout(resolve, 500))

    // Read battery
    await this.readBattery()
    await new Promise(resolve => setTimeout(resolve, 300))

    // Start heart rate measurement
    await this.startHeartRateMeasurement()
    await new Promise(resolve => setTimeout(resolve, 2000)) // Wait for measurement

    // Start blood oxygen measurement
    await this.startBloodOxygenMeasurement()
    await new Promise(resolve => setTimeout(resolve, 2000)) // Wait for measurement

    // Get historical data
    await this.getSingleHeartRateData()
    await new Promise(resolve => setTimeout(resolve, 300))

    await this.getBloodOxygenData()
    await new Promise(resolve => setTimeout(resolve, 300))

    await this.getTemperatureData()
    await new Promise(resolve => setTimeout(resolve, 300))

    await this.getHRVData()
    await new Promise(resolve => setTimeout(resolve, 300))

    await this.getTotalStepData()
    await new Promise(resolve => setTimeout(resolve, 300))

    console.log('All vital readings requested')
  }

  // Handle responses from watch
  private handleResponse(value: DataView): void {
    const command = value.getUint8(0)

    // Check for error
    if (command & 0x80) {
      console.error('Command error:', command.toString(16))
      return
    }

    const vitals: Partial<VitalWatchData> = {}
    let hasData = false

    switch (command) {
      case 0x13: // Battery level
        vitals.battery = value.getUint8(1)
        hasData = true
        console.log('Battery:', vitals.battery + '%')
        break

      case 0x09: // Real-time vitals
        // Steps (4 bytes, AA BB CC DD)
        vitals.steps = value.getUint32(1, false) // Big endian
        
        // Heart rate (byte UU at position 20)
        if (value.byteLength > 20) {
          vitals.heartRate = value.getUint8(20)
        }
        
        // Temperature (2 bytes T1 T2 at positions 21-22)
        if (value.byteLength > 22) {
          const tempRaw = value.getUint16(21, false)
          vitals.temperature = tempRaw / 10 // Celsius
        }
        
        hasData = true
        console.log('Real-time vitals:', vitals)
        break

      case 0x28: // Health measurement response
        vitals.heartRate = value.getUint8(2) // BB
        vitals.spo2 = value.getUint8(3)      // CC (blood oxygen)
        vitals.hrv = value.getUint8(4)       // DD
        vitals.fatigue = value.getUint8(5)   // EE
        vitals.systolic = value.getUint8(6)  // FF (blood pressure)
        vitals.diastolic = value.getUint8(7) // GG
        hasData = true
        console.log('Health measurement:', vitals)
        break

      case 0x55: // Single heart rate data
        if (value.byteLength >= 10) {
          const year = this.bcdToDecimal(value.getUint8(3))
          const month = this.bcdToDecimal(value.getUint8(4))
          const day = this.bcdToDecimal(value.getUint8(5))
          const hour = this.bcdToDecimal(value.getUint8(6))
          const minute = this.bcdToDecimal(value.getUint8(7))
          const second = this.bcdToDecimal(value.getUint8(8))
          vitals.heartRate = value.getUint8(9)
          vitals.timestamp = new Date(2000 + year, month - 1, day, hour, minute, second)
          hasData = true
          console.log('Heart rate data:', vitals)
        }
        break

      case 0x60: // Blood oxygen data (manual)
        if (value.byteLength >= 10) {
          vitals.spo2 = value.getUint8(9)
          hasData = true
          console.log('Blood oxygen:', vitals.spo2 + '%')
        }
        break

      case 0x62: // Temperature data
        if (value.byteLength >= 11) {
          const tempRaw = value.getUint16(9, false) // Big endian
          vitals.temperature = tempRaw / 10
          hasData = true
          console.log('Temperature:', vitals.temperature + '°C')
        }
        break

      case 0x56: // HRV data
        if (value.byteLength >= 15) {
          vitals.hrv = value.getUint8(9)
          vitals.vascularAging = value.getUint8(10)
          vitals.heartRate = value.getUint8(11)
          vitals.fatigue = value.getUint8(12)
          vitals.systolic = value.getUint8(13)
          vitals.diastolic = value.getUint8(14)
          hasData = true
          console.log('HRV data:', vitals)
        }
        break

      case 0x51: // Total step data
        if (value.byteLength >= 27) {
          const steps = value.getUint32(5, false) // Big endian
          vitals.steps = steps
          hasData = true
          console.log('Total steps:', vitals.steps)
        }
        break

      case 0x27: // Device info
        if (value.byteLength >= 14) {
          const version = `${value.getUint8(1)}.${value.getUint8(2)}.${value.getUint8(3)}.${value.getUint8(4)}`
          console.log('Firmware version:', version)
        }
        break

      case 0x9C: // ECG measurement status
        const status = value.getUint8(1)
        console.log('ECG Status:', status)
        if (status === 3 && value.byteLength >= 15) {
          // Measurement complete
          vitals.hrv = value.getUint8(2)
          vitals.vascularAging = value.getUint8(3)
          vitals.heartRate = value.getUint8(4)
          vitals.fatigue = value.getUint8(5)
          vitals.systolic = value.getUint8(6)
          vitals.diastolic = value.getUint8(7)
          vitals.mood = value.getUint8(8)
          vitals.respirationRate = value.getUint8(9)
          hasData = true
          console.log('ECG Complete:', vitals)
        }
        break

      default:
        console.log('Unknown response:', command.toString(16))
    }

    // Notify callback if we have data
    if (hasData && this.onVitalUpdate) {
      this.onVitalUpdate(vitals as VitalWatchData)
    }
  }

  // Stop all measurements
  async stopAllMeasurements(): Promise<void> {
    try {
      await this.stopECGMeasurement()
    } catch (error) {
      console.error('Error stopping measurements:', error)
    }
  }
}

// Data types
export interface VitalWatchData {
  heartRate?: number
  spo2?: number
  temperature?: number
  systolic?: number
  diastolic?: number
  hrv?: number
  fatigue?: number
  vascularAging?: number
  mood?: number
  respirationRate?: number
  steps?: number
  battery?: number
  timestamp?: Date
}

// Bluetooth scanning and connection helpers
export async function scanForDevices(): Promise<BluetoothDevice> {
  if (!navigator.bluetooth) {
    throw new Error('Web Bluetooth API is not available in this browser')
  }

  const device = await navigator.bluetooth.requestDevice({
    filters: [
      { services: [0xFFF0] }
    ],
    optionalServices: [0xFFF0]
  })

  return device
}

export async function connectDevice(device: BluetoothDevice): Promise<{
  server: BluetoothRemoteGATTServer
  device: BluetoothDevice
}> {
  if (!device.gatt) {
    throw new Error('Device does not support GATT')
  }

  const server = await device.gatt.connect()
  return { server, device }
}

// Usage example:
export async function readVitalsFromWatch(deviceId: string, server: BluetoothRemoteGATTServer, onUpdate: (vitals: VitalWatchData) => void) {
  const reader = new VitalWatchReader(deviceId)
  
  // Set up callback for vital updates
  reader.onUpdate(onUpdate)
  
  // Initialize connection
  await reader.initialize(server)
  
  // Read all vitals
  await reader.readAllVitals()
  
  return reader
}

