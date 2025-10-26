import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Smartphone, Bluetooth, Search, Battery, Wifi, WifiOff, Plus, AlertCircle, Trash2, Activity, Heart, Thermometer, Droplets, TrendingUp, Footprints } from "lucide-react";
import { toast } from "sonner";
import * as BLE from "@/lib/bleVitalWatch";

// Device Item Component with Live Vitals Display
function DeviceItemWithVitals({ device, onDelete }: { device: any; onDelete: (device: any) => void }) {
  const [vitals, setVitals] = useState<any>(null);
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);

  // Fetch latest vitals for this device
  const { data: latestVitals } = trpc.vitals.getByDeviceId.useQuery(
    { deviceId: device.id, limit: 1 },
    { refetchInterval: 5000 } // Refresh every 5 seconds
  );

  useEffect(() => {
    if (latestVitals && latestVitals.length > 0) {
      setVitals(latestVitals[0]);
      setLastUpdate(new Date(latestVitals[0].timestamp));
    }
  }, [latestVitals]);

  const testConnection = async () => {
    setIsTestingConnection(true);
    try {
      // Scan and connect to device
      const bleDevice = await BLE.scanForDevices();
      const connection = await BLE.connectDevice(bleDevice);
      
      toast.info("Reading vitals from device...");
      
      // Create reader and read all vitals
      const reader = new BLE.VitalWatchReader(device.deviceId);
      
      let receivedVitals: any = {};
      reader.onUpdate((newVitals) => {
        receivedVitals = { ...receivedVitals, ...newVitals };
        setVitals((prev: any) => ({ ...prev, ...newVitals }));
        setLastUpdate(new Date());
      });
      
      await reader.initialize(connection.server);
      await reader.readAllVitals();
      
      toast.success(`Device connected! Reading vitals...`);
      
      // Disconnect
      if (connection.server?.connected) {
        connection.server.disconnect();
      }
    } catch (error: any) {
      toast.error("Connection test failed: " + error.message);
    } finally {
      setIsTestingConnection(false);
    }
  };

  return (
    <div className="p-4 border rounded-lg hover:bg-gray-50 transition-colors">
      <div className="flex items-start justify-between">
        {/* Device Info */}
        <div className="flex items-start gap-4 flex-1">
          <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
            <Smartphone className="w-6 h-6 text-blue-600" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold">{device.deviceName}</h3>
            <p className="text-sm text-gray-500">
              {device.deviceType} • {device.deviceId}
            </p>
            {device.firmwareVersion && (
              <p className="text-xs text-gray-400">v{device.firmwareVersion}</p>
            )}
            
            {/* Live Vitals Display */}
            {vitals && Object.keys(vitals).length > 0 && (
              <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                <div className="grid grid-cols-2 gap-3">
                  {vitals.heartRate && (
                    <div className="flex items-center gap-2">
                      <Heart className="w-5 h-5 text-red-500" />
                      <div>
                        <div className="text-xs text-gray-500">Heart Rate</div>
                        <div className="font-semibold">{vitals.heartRate} <span className="text-xs font-normal">bpm</span></div>
                      </div>
                    </div>
                  )}
                  {vitals.spo2 && (
                    <div className="flex items-center gap-2">
                      <Droplets className="w-5 h-5 text-blue-500" />
                      <div>
                        <div className="text-xs text-gray-500">SpO2</div>
                        <div className="font-semibold">{vitals.spo2} <span className="text-xs font-normal">%</span></div>
                      </div>
                    </div>
                  )}
                  {vitals.temperature && (
                    <div className="flex items-center gap-2">
                      <Thermometer className="w-5 h-5 text-orange-500" />
                      <div>
                        <div className="text-xs text-gray-500">Temperature</div>
                        <div className="font-semibold">{vitals.temperature.toFixed(1)} <span className="text-xs font-normal">°C</span></div>
                      </div>
                    </div>
                  )}
                  {vitals.systolic && vitals.diastolic && (
                    <div className="flex items-center gap-2">
                      <Activity className="w-5 h-5 text-purple-500" />
                      <div>
                        <div className="text-xs text-gray-500">Blood Pressure</div>
                        <div className="font-semibold">{vitals.systolic}/{vitals.diastolic} <span className="text-xs font-normal">mmHg</span></div>
                      </div>
                    </div>
                  )}
                  {vitals.hrv && (
                    <div className="flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-green-500" />
                      <div>
                        <div className="text-xs text-gray-500">HRV</div>
                        <div className="font-semibold">{vitals.hrv} <span className="text-xs font-normal">ms</span></div>
                      </div>
                    </div>
                  )}
                  {vitals.steps && (
                    <div className="flex items-center gap-2">
                      <Footprints className="w-5 h-5 text-indigo-500" />
                      <div>
                        <div className="text-xs text-gray-500">Steps</div>
                        <div className="font-semibold">{vitals.steps.toLocaleString()}</div>
                      </div>
                    </div>
                  )}
                  {vitals.battery && (
                    <div className="flex items-center gap-2">
                      <Battery className="w-5 h-5 text-gray-600" />
                      <div>
                        <div className="text-xs text-gray-500">Battery</div>
                        <div className="font-semibold">{vitals.battery} <span className="text-xs font-normal">%</span></div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
            
            {lastUpdate && (
              <p className="text-xs text-gray-400 mt-2">
                Last reading: {lastUpdate.toLocaleTimeString()}
              </p>
            )}
            
            {!vitals && (
              <p className="text-sm text-gray-400 mt-2">No vitals data available</p>
            )}
          </div>
        </div>
        
        {/* Actions */}
        <div className="flex items-start gap-2">
          <div className="text-right mr-2">
            <div className="flex items-center gap-2">
              {device.connectionStatus === "connected" ? (
                <Wifi className="w-4 h-4 text-green-500" />
              ) : (
                <WifiOff className="w-4 h-4 text-gray-400" />
              )}
              <Badge variant={device.connectionStatus === "connected" ? "default" : "secondary"}>
                {device.connectionStatus}
              </Badge>
            </div>
            <div className="flex items-center gap-1 mt-1 text-sm text-gray-500">
              <Battery className="w-4 h-4" />
              {device.batteryLevel || 0}%
            </div>
          </div>
          <Button 
            variant="outline" 
            size="sm"
            onClick={testConnection}
            disabled={isTestingConnection}
          >
            {isTestingConnection ? "Testing..." : "Test"}
          </Button>
          <Button 
            variant="destructive" 
            size="sm"
            onClick={() => onDelete(device)}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function Devices() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [scannedDevice, setScannedDevice] = useState<BluetoothDevice | null>(null);
  const [isManualDialogOpen, setIsManualDialogOpen] = useState(false);
  const [bleSupported, setBleSupported] = useState(true);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deviceToDelete, setDeviceToDelete] = useState<any>(null);
  
  // Check BLE support on mount
  useEffect(() => {
    setBleSupported('bluetooth' in navigator);
  }, []);
  
  const { data: devices, refetch } = trpc.devices.list.useQuery();
  const createDevice = trpc.devices.create.useMutation({
    onSuccess: () => {
      toast.success("Device registered successfully");
      refetch();
    },
    onError: (error) => {
      toast.error("Failed to register device: " + error.message);
    },
  });

  const deleteDevice = trpc.devices.delete.useMutation({
    onSuccess: () => {
      toast.success("Device deleted successfully");
      refetch();
      setDeleteDialogOpen(false);
      setDeviceToDelete(null);
    },
    onError: (error) => {
      toast.error("Failed to delete device: " + error.message);
    },
  });

  const handleDeleteDevice = (device: any) => {
    setDeviceToDelete(device);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (deviceToDelete) {
      deleteDevice.mutate({ id: deviceToDelete.id });
    }
  };

  const handleScan = async () => {
    setIsScanning(true);
    
    // Log browser info for debugging
    console.log('Browser:', navigator.userAgent);
    console.log('Bluetooth available:', 'bluetooth' in navigator);
    console.log('HTTPS:', window.location.protocol === 'https:');
    
    try {
      const device = await BLE.scanForDevices();
      setScannedDevice(device);
      toast.success(`Found device: ${device.name}`);
      
      // Auto-connect and register
      toast.info('Connecting to device...');
      const vitalDevice = await BLE.connectDevice(device);
      
      toast.info('Reading device information...');
      
      // Create reader and initialize
      const reader = new BLE.VitalWatchReader(device.id);
      await reader.initialize(vitalDevice.server);
      
      // Read battery
      let batteryLevel = 100;
      reader.onUpdate((vitals) => {
        if (vitals.battery) {
          batteryLevel = vitals.battery;
        }
      });
      
      await reader.readBattery();
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Register device in database
      createDevice.mutate({
        deviceId: device.id,
        deviceName: device.name || "Unknown Device",
        firmwareVersion: "1.0.0",
        batteryLevel: batteryLevel,
        connectionStatus: "connected",
      });
      
      if (vitalDevice.server?.connected) {
        vitalDevice.server.disconnect();
      }
    } catch (error: any) {
      console.error('Scan error:', error);
      
      if (error.message.includes("cancelled")) {
        toast.info("Device scan cancelled");
      } else if (error.message.includes("not available")) {
        // Show detailed error in a more visible way
        toast.error("Web Bluetooth Not Available", {
          description: "Please use Chrome, Edge, or Opera browser on desktop or Android.",
          duration: 10000,
        });
      } else {
        toast.error("Scan Failed", {
          description: error.message,
          duration: 8000,
        });
      }
    } finally {
      setIsScanning(false);
    }
  };

  const filteredDevices = devices?.filter((device) =>
    device.deviceName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    device.deviceId.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const connectedCount = devices?.filter(d => d.connectionStatus === "connected").length || 0;
  const lowBatteryCount = devices?.filter(d => (d.batteryLevel || 0) < 20).length || 0;

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">Device Management</h1>
          <p className="text-gray-500 mt-1">Manage Bluetooth monitoring devices and their connections</p>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="scanner" className="space-y-4">
          <TabsList>
            <TabsTrigger value="scanner" className="gap-2">
              <Bluetooth className="w-4 h-4" />
              Device Scanner
            </TabsTrigger>
            <TabsTrigger value="registry" className="gap-2">
              <Smartphone className="w-4 h-4" />
              Device Registry
            </TabsTrigger>
          </TabsList>

          {/* Scanner Tab */}
          <TabsContent value="scanner" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Bluetooth className="w-5 h-5 text-blue-500" />
                  <CardTitle>Device Scanner</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* BLE Support Warning */}
                {!bleSupported && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      <strong>Web Bluetooth Not Supported</strong>
                      <br />
                      Your browser doesn't support Web Bluetooth API. Please use Chrome, Edge, or Opera on desktop or Android.
                      <br />
                      <span className="text-sm">You can still manually register devices below.</span>
                    </AlertDescription>
                  </Alert>
                )}
                
                <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                  <div className="flex-1">
                    <p className="font-medium">
                      {scannedDevice ? `Connected: ${scannedDevice.name}` : "0 connected"}
                    </p>
                    <p className="text-sm text-gray-600 mt-1">
                      Supported: Heart Rate, Blood Pressure, Pulse Oximeters, Thermometers
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button onClick={handleScan} disabled={isScanning || !bleSupported}>
                      <Bluetooth className="w-4 h-4 mr-2" />
                      {isScanning ? "Scanning..." : "Scan for Devices"}
                    </Button>
                    <Dialog open={isManualDialogOpen} onOpenChange={setIsManualDialogOpen}>
                      <DialogTrigger asChild>
                        <Button variant="outline">
                          <Plus className="w-4 h-4 mr-2" />
                          Manual Register
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Manually Register Device</DialogTitle>
                          <DialogDescription>
                            Enter device information manually (for testing or when BLE is unavailable)
                          </DialogDescription>
                        </DialogHeader>
                        <form onSubmit={(e) => {
                          e.preventDefault();
                          const formData = new FormData(e.currentTarget);
                          createDevice.mutate({
                            deviceId: formData.get("deviceId") as string,
                            deviceName: formData.get("deviceName") as string,
                            deviceType: formData.get("deviceType") as string || "vital_watch",
                            firmwareVersion: formData.get("firmwareVersion") as string || "1.0.0",
                            batteryLevel: parseInt(formData.get("batteryLevel") as string) || 100,
                            connectionStatus: "disconnected",
                          });
                          setIsManualDialogOpen(false);
                        }} className="space-y-4">
                          <div className="space-y-2">
                            <Label htmlFor="deviceId">Device ID / MAC Address *</Label>
                            <Input id="deviceId" name="deviceId" placeholder="AA:BB:CC:DD:EE:FF" required />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="deviceName">Device Name *</Label>
                            <Input id="deviceName" name="deviceName" placeholder="HME-001" required />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="deviceType">Device Type</Label>
                            <Input id="deviceType" name="deviceType" placeholder="vital_watch" />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="firmwareVersion">Firmware Version</Label>
                            <Input id="firmwareVersion" name="firmwareVersion" placeholder="1.0.0" />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="batteryLevel">Battery Level (%)</Label>
                            <Input id="batteryLevel" name="batteryLevel" type="number" min="0" max="100" placeholder="100" />
                          </div>
                          <div className="flex justify-end gap-2">
                            <Button type="button" variant="outline" onClick={() => setIsManualDialogOpen(false)}>
                              Cancel
                            </Button>
                            <Button type="submit" disabled={createDevice.isPending}>
                              {createDevice.isPending ? "Registering..." : "Register Device"}
                            </Button>
                          </div>
                        </form>
                      </DialogContent>
                    </Dialog>
                  </div>
                </div>

                {/* Instructions */}
                <div className="space-y-3">
                  <h3 className="font-semibold">How to Connect Medical Devices</h3>
                  <ol className="space-y-2 text-sm text-gray-600">
                    <li className="flex gap-2">
                      <span className="font-semibold text-blue-600">1.</span>
                      <span><strong>Prepare your device:</strong> Put your medical device in pairing/discovery mode (refer to device manual)</span>
                    </li>
                    <li className="flex gap-2">
                      <span className="font-semibold text-blue-600">2.</span>
                      <span><strong>Scan:</strong> Click "Scan for Devices" to search for nearby compatible devices</span>
                    </li>
                    <li className="flex gap-2">
                      <span className="font-semibold text-blue-600">3.</span>
                      <span><strong>Connect:</strong> Select your device from the list and click "Connect"</span>
                    </li>
                    <li className="flex gap-2">
                      <span className="font-semibold text-blue-600">4.</span>
                      <span><strong>Allow permissions:</strong> Grant Bluetooth permissions when prompted by your browser</span>
                    </li>
                    <li className="flex gap-2">
                      <span className="font-semibold text-blue-600">5.</span>
                      <span><strong>Start monitoring:</strong> Your device will begin transmitting vital data automatically</span>
                    </li>
                  </ol>

                  <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg mt-4">
                    <p className="text-sm text-blue-800">
                      <strong>Requirements:</strong>
                    </p>
                    <ul className="text-sm text-blue-700 mt-2 space-y-1">
                      <li>• HTTPS connection</li>
                      <li>• Compatible browser (Chrome, Edge, Opera)</li>
                      <li>• Bluetooth enabled on your device</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Registry Tab */}
          <TabsContent value="registry" className="space-y-4">
            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-gray-500">Total Devices</CardTitle>
                  <Smartphone className="w-4 h-4 text-gray-400" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{devices?.length || 0}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-gray-500">Connected</CardTitle>
                  <Wifi className="w-4 h-4 text-gray-400" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">{connectedCount}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-gray-500">Low Battery</CardTitle>
                  <Battery className="w-4 h-4 text-gray-400" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-red-600">{lowBatteryCount}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-gray-500">Avg Battery</CardTitle>
                  <Battery className="w-4 h-4 text-gray-400" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">0%</div>
                </CardContent>
              </Card>
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search devices by name, ID, or type..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Devices List */}
            <Card>
              <CardContent className="pt-6">
                {filteredDevices && filteredDevices.length > 0 ? (
                  <div className="space-y-2">
                    {filteredDevices.map((device) => (
                      <DeviceItemWithVitals key={device.id} device={device} onDelete={handleDeleteDevice} />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Smartphone className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500">No devices found</p>
                    <p className="text-sm text-gray-400 mt-1">
                      Get started by adding your first monitoring device.
                    </p>
                    <Button className="mt-4" onClick={() => document.querySelector<HTMLButtonElement>('[value="scanner"]')?.click()}>
                      <Plus className="w-4 h-4 mr-2" />
                      Add Device
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Device</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this device? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {deviceToDelete && (
              <div className="p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <Smartphone className="w-8 h-8 text-gray-400" />
                  <div>
                    <p className="font-semibold">{deviceToDelete.deviceName}</p>
                    <p className="text-sm text-gray-500">{deviceToDelete.deviceId}</p>
                  </div>
                </div>
              </div>
            )}
            <div className="flex justify-end gap-2">
              <Button 
                variant="outline" 
                onClick={() => setDeleteDialogOpen(false)}
                disabled={deleteDevice.isPending}
              >
                Cancel
              </Button>
              <Button 
                variant="destructive" 
                onClick={confirmDelete}
                disabled={deleteDevice.isPending}
              >
                {deleteDevice.isPending ? "Deleting..." : "Delete Device"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}

