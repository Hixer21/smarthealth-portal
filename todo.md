# SmartHealth Portal TODO

## Database Schema & Backend API
- [x] Create database schema for patients, devices, vitals, and alerts
- [x] Configure MongoDB connection using provided connection string
- [x] Build patient management API (CRUD operations)
- [x] Build device management API (CRUD operations)
- [x] Build vitals data storage and retrieval API
- [x] Build alerts management API

## BLE Integration
- [x] Implement Web Bluetooth API scanner for Vital Watch devices
- [x] Implement 16-byte packet protocol with CRC validation
- [x] Implement device connection and pairing logic
- [x] Implement real-time vitals reading (Heart Rate, Blood Pressure, Temperature, SpO2)
- [ ] Implement automatic device registration to database
- [x] Handle device battery status monitoring

## Frontend Pages
- [x] Dashboard page with live vital signs cards
- [x] Patient Management page with search and add patient functionality
- [x] Device Management page with BLE scanner and device registry
- [x] Device Scanner tab with "Scan for Devices" button
- [x] Device Registry tab showing all registered devices
- [ ] Vitals Timeline page with interactive charts and filters
- [ ] Alerts page (if needed)
- [ ] Reports page (if needed)
- [ ] Settings page (if needed)

## Device-Patient Assignment
- [ ] Create UI to assign devices to patients
- [ ] Create UI to view all devices and their assignments
- [ ] Create UI to reassign or remove device assignments
- [ ] Show device list when adding/editing patients

## Real-time Features
- [ ] Implement WebSocket/polling for real-time dashboard updates
- [ ] Auto-refresh vital signs when new data arrives
- [ ] Show connection status indicators
- [ ] Handle device disconnection gracefully

## UI/UX
- [ ] Implement sidebar navigation matching screenshots
- [ ] Implement dashboard cards with statistics
- [ ] Implement live vital signs cards with progress bars
- [ ] Implement responsive design
- [ ] Add loading states and error handling
- [ ] Add empty states for no data scenarios




## Bugs to Fix
- [x] Add better error handling and debugging for BLE scanner
- [x] Add manual device registration fallback when BLE is not available




## New Features Requested
- [x] Add device assignment when adding/editing patients (show list of available devices)
- [ ] Add ability to remove assigned devices from patients (in manage devices dialog)
- [x] Update dashboard to show only patient cards (not mock vital signs)
- [x] Add AI danger detection to analyze vital signs and flag at-risk patients
- [x] Create Vitals Timeline page showing patients with their devices and real-time vitals
- [x] Display patient-specific vital signs on dashboard cards



## Latest Feature Request
- [x] Display all vital signs (Heart Rate, Blood Pressure, Temperature, SpO2) on patient cards in dashboard




## New Features - Device Management & BLE Data
- [x] Create Manage Devices dialog for patients to assign/remove devices
- [x] Implement real-time BLE data reading from Vital Watch
- [x] Parse BLE packets according to protocol and store vitals in database
- [x] Auto-update dashboard when new vitals are received
- [x] Add connection status monitoring for devices




## Device Deletion Feature
- [x] Add delete button to device list in Devices page
- [x] Implement delete confirmation dialog
- [x] Add delete device API endpoint




## Reports Page Feature
- [x] Create Reports page showing all vitals history in a single list
- [x] Add patient name filter to Reports page
- [x] Display vital type, value, timestamp, and patient info for each record
- [x] Add export functionality for reports




## ECG Feature
- [x] Add ECG button to each patient card in Vitals Timeline
- [x] Implement 0x90 command to trigger ECG measurement on Vital Watch
- [x] Capture and parse ECG data from BLE device
- [x] Display ECG data as a real-time chart visualization
- [x] Add PDF export functionality for ECG reports with patient info and timestamp
- [x] Save ECG reports to database linked to patient ID
- [x] Store ECG data in Reports section




## Pre-Publish Requirements
- [x] Ensure all device vitals data is automatically linked to assigned patient
- [x] Verify BLE monitoring service stores vitals with correct patientId
- [x] Test complete flow: device assignment → data collection → patient history
- [x] Create device monitoring manager for automatic data collection




## Real-Time Vitals Display Fix
- [x] Show real-time vitals on patient cards only if device is assigned
- [x] Display "No vitals available" message when patient has no assigned devices
- [x] Auto-refresh vitals display when new data arrives from BLE devices (every 5 seconds)
- [x] Ensure each patient only sees vitals from their own assigned devices
- [x] Show latest vital values with timestamps
- [x] Display different messages for no devices vs no data yet




## BLE Protocol Accuracy Update
- [x] Review VitalWatchBLEProtocols.pdf for exact packet structure
- [x] Update BLE parsing to match exact protocol specifications
- [x] Implement correct command codes for each vital sign type (0x09, 0x60, 0x62, 0x90, etc.)
- [x] Parse data bytes according to protocol documentation (little endian, divide by 10/100)
- [x] Validate CRC checksums for data integrity
- [x] Add functions for blood oxygen (0x60), temperature (0x62), blood pressure (0x57)
- [ ] Test with real Vital Watch device to verify accurate readings




## Device Vitals Display for Debugging
- [x] Add live vitals display in Device Registry page
- [x] Show real-time readings from connected devices (Heart Rate, SpO2, Temperature, Blood Pressure)
- [x] Display last reading timestamp
- [x] Add "Test" button to manually trigger vitals reading from BLE device
- [x] Show connection status and battery indicators
- [x] Auto-refresh vitals every 5 seconds




## Integrate Tested BLE Code
- [x] Replace current BLE library with tested VitalWatchReader.ts code
- [x] Update device pages to use the new tested implementation
- [x] Fix TypeScript errors and compatibility issues
- [ ] Test all vital signs reading with real Vital Watch device (Heart Rate, SpO2, Temperature, Blood Pressure, HRV)




## New Feature Requests - Device Focus
- [x] Hide Patients page and make it "Coming Soon"
- [x] Add comprehensive vitals display for each device in Devices page
- [x] Display all vitals (Heart Rate, SpO2, Temperature, Blood Pressure, HRV, Steps, Battery) on device cards
- [x] Show last update timestamp for each vital
- [ ] Fix device scanning - ensure portal can detect Vital Watch devices

