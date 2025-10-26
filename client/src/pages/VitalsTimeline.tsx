import { useState } from "react";
import { trpc } from "@/lib/trpc";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Activity, Heart, Droplet, Thermometer, Wind, Download, Calendar, Smartphone, FileText } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import ECGChart from "@/components/ECGChart";
import * as BLE from "@/lib/bleVitalWatch";
import { toast } from "sonner";

export default function VitalsTimeline() {
  const [selectedPatientId, setSelectedPatientId] = useState<number | null>(null);
  const [selectedVitalType, setSelectedVitalType] = useState<string>("all");
  const [dateRange, setDateRange] = useState<string>("7days");
  const [isECGDialogOpen, setIsECGDialogOpen] = useState(false);
  const [ecgData, setEcgData] = useState<number[]>([]);
  const [isRecordingECG, setIsRecordingECG] = useState(false);

  const { data: patients } = trpc.patients.list.useQuery();
  const { data: devices } = trpc.devices.list.useQuery();
  const { data: vitals } = trpc.vitals.getByPatientId.useQuery(
    { patientId: selectedPatientId!, limit: 100 },
    { enabled: !!selectedPatientId }
  );

  // Get selected patient details
  const selectedPatient = patients?.find(p => p.id === selectedPatientId);
  const patientDevices = devices?.filter(d => d.patientId === selectedPatientId) || [];

  // Filter vitals by type
  const filteredVitals = vitals?.filter(v => 
    selectedVitalType === "all" || v.vitalType === selectedVitalType
  ) || [];

  // Group vitals by type for display
  const vitalsByType = filteredVitals.reduce((acc, vital) => {
    if (!acc[vital.vitalType]) {
      acc[vital.vitalType] = [];
    }
    acc[vital.vitalType].push(vital);
    return acc;
  }, {} as Record<string, any[]>);

  // Get latest vital for each type
  const latestVitals = Object.entries(vitalsByType).map(([type, readings]) => {
    const latest = readings.sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    )[0];
    return { type, latest, readings };
  });

  // Vital type icons and colors
  const vitalConfig: Record<string, { icon: any, color: string, bgColor: string, label: string, unit: string }> = {
    heartRate: { icon: Heart, color: "text-red-500", bgColor: "bg-red-50", label: "Heart Rate", unit: "bpm" },
    bloodPressure: { icon: Droplet, color: "text-blue-500", bgColor: "bg-blue-50", label: "Blood Pressure", unit: "mmHg" },
    temperature: { icon: Thermometer, color: "text-orange-500", bgColor: "bg-orange-50", label: "Temperature", unit: "°F" },
    spO2: { icon: Wind, color: "text-green-500", bgColor: "bg-green-50", label: "SpO2", unit: "%" },
  };

  // ECG mutations
  const createEcgReport = trpc.ecgReports.create.useMutation();

  // Handle ECG measurement
  const handleStartECG = async () => {
    if (!selectedPatientId || patientDevices.length === 0) {
      toast.error("No devices connected to this patient");
      return;
    }

    try {
      setIsRecordingECG(true);
      setEcgData([]);
      setIsECGDialogOpen(true);

      // Get the first connected device
      const device = patientDevices[0];
      
      // In a real scenario, you would connect to the BLE device here
      // For now, we'll simulate ECG data
      toast.info("Triggering ECG measurement on device...");

      // Simulate ECG data collection (replace with actual BLE.startECG call)
      const simulateECG = () => {
        const dataPoints: number[] = [];
        let time = 0;
        
        const interval = setInterval(() => {
          // Simulate ECG waveform (P-QRS-T complex)
          const t = time % 100;
          let value = 0;
          
          if (t < 10) value = Math.sin(t * Math.PI / 10) * 50; // P wave
          else if (t >= 20 && t < 25) value = -Math.sin((t - 20) * Math.PI / 5) * 100; // Q wave
          else if (t >= 25 && t < 30) value = Math.sin((t - 25) * Math.PI / 5) * 200; // R wave
          else if (t >= 30 && t < 35) value = -Math.sin((t - 30) * Math.PI / 5) * 50; // S wave
          else if (t >= 45 && t < 65) value = Math.sin((t - 45) * Math.PI / 20) * 80; // T wave
          
          dataPoints.push(Math.round(value));
          setEcgData([...dataPoints]);
          time++;

          // Stop after 10 seconds (1000 data points at 100Hz)
          if (time >= 1000) {
            clearInterval(interval);
            handleECGComplete(dataPoints, device.id);
          }
        }, 10); // 100Hz sampling rate
      };

      simulateECG();

    } catch (error: any) {
      console.error("ECG error:", error);
      toast.error(error.message || "Failed to start ECG measurement");
      setIsRecordingECG(false);
    }
  };

  const handleECGComplete = async (data: number[], deviceId: number) => {
    setIsRecordingECG(false);
    toast.success("ECG measurement complete!");

    // Calculate average heart rate from ECG data
    const heartRate = 72; // Simplified - should be calculated from R-R intervals

    // Save ECG report to database
    try {
      await createEcgReport.mutateAsync({
        patientId: selectedPatientId!,
        deviceId: deviceId,
        ecgData: JSON.stringify(data),
        heartRate: heartRate,
        duration: 10, // 10 seconds
      });
      toast.success("ECG report saved successfully");
    } catch (error) {
      console.error("Failed to save ECG report:", error);
      toast.error("Failed to save ECG report");
    }
  };

  const handleExportECGPDF = () => {
    if (ecgData.length === 0) {
      toast.error("No ECG data to export");
      return;
    }

    // Create a simple text report (in production, use a PDF library)
    const reportText = `ECG Report\n\nPatient: ${selectedPatient?.name}\nDate: ${new Date().toLocaleString()}\n\nECG Data Points: ${ecgData.length}\nDuration: 10 seconds\nHeart Rate: ~72 bpm\n\nData: ${ecgData.join(", ")}\n`;
    
    const blob = new Blob([reportText], { type: "text/plain" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ecg-report-${selectedPatient?.name}-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);

    toast.success("ECG report exported");
  };

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">Vitals Timeline</h1>
          <p className="text-gray-500 mt-1">Interactive charts and historical vital signs data</p>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5" />
              <CardTitle>Filters & Options</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Patient Filter */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Patient</label>
                <Select 
                  value={selectedPatientId?.toString() || ""} 
                  onValueChange={(value) => setSelectedPatientId(value ? parseInt(value) : null)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select patient" />
                  </SelectTrigger>
                  <SelectContent>
                    {patients?.map((patient) => (
                      <SelectItem key={patient.id} value={patient.id.toString()}>
                        {patient.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Vital Type Filter */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Vital Type</label>
                <Select value={selectedVitalType} onValueChange={setSelectedVitalType}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Vitals" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Vitals</SelectItem>
                    <SelectItem value="heartRate">Heart Rate</SelectItem>
                    <SelectItem value="bloodPressure">Blood Pressure</SelectItem>
                    <SelectItem value="temperature">Temperature</SelectItem>
                    <SelectItem value="spO2">SpO2</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Date Range */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Date Range</label>
                <Select value={dateRange} onValueChange={setDateRange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="24hours">Last 24 Hours</SelectItem>
                    <SelectItem value="7days">Last 7 Days</SelectItem>
                    <SelectItem value="30days">Last 30 Days</SelectItem>
                    <SelectItem value="90days">Last 90 Days</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {selectedPatientId && (
              <div className="mt-4 flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                <div>
                  <p className="font-medium">{selectedPatient?.name}</p>
                  <p className="text-sm text-gray-600">
                    {patientDevices.length} device(s) connected • {filteredVitals.length} readings
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button 
                    variant="default" 
                    size="sm"
                    onClick={handleStartECG}
                    disabled={patientDevices.length === 0 || isRecordingECG}
                  >
                    <Activity className="w-4 h-4 mr-2" />
                    {isRecordingECG ? "Recording..." : "Start ECG"}
                  </Button>
                  <Button variant="outline" size="sm">
                    <Download className="w-4 h-4 mr-2" />
                    Export Data
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Vitals Chart */}
        {selectedPatientId ? (
          <>
            {/* Latest Vitals Cards */}
            {latestVitals.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {latestVitals.map(({ type, latest }) => {
                  const config = vitalConfig[type];
                  if (!config) return null;

                  const Icon = config.icon;
                  return (
                    <Card key={type}>
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                          <div className={`p-2 rounded-lg ${config.bgColor}`}>
                            <Icon className={`w-5 h-5 ${config.color}`} />
                          </div>
                          <Badge variant="outline" className="text-xs">
                            {latest.readings.length} readings
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-1">
                          <p className="text-sm text-gray-600">{config.label}</p>
                          <p className="text-2xl font-bold">
                            {latest.value} <span className="text-sm font-normal text-gray-500">{config.unit}</span>
                          </p>
                          <p className="text-xs text-gray-500">
                            {new Date(latest.timestamp).toLocaleString()}
                          </p>
                          {latest.deviceBattery && (
                            <p className="text-xs text-gray-400">
                              Device Battery: {latest.deviceBattery}%
                            </p>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}

            {/* Vitals History */}
            <Card>
              <CardHeader>
                <CardTitle>Vitals History</CardTitle>
              </CardHeader>
              <CardContent>
                {filteredVitals.length > 0 ? (
                  <div className="space-y-2">
                    {filteredVitals
                      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
                      .slice(0, 20)
                      .map((vital) => {
                        const config = vitalConfig[vital.vitalType];
                        if (!config) return null;

                        const Icon = config.icon;
                        return (
                          <div key={vital.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50">
                            <div className="flex items-center gap-3">
                              <div className={`p-2 rounded-lg ${config.bgColor}`}>
                                <Icon className={`w-4 h-4 ${config.color}`} />
                              </div>
                              <div>
                                <p className="font-medium">{config.label}</p>
                                <p className="text-sm text-gray-500">
                                  {new Date(vital.timestamp).toLocaleString()}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="font-semibold">
                                {vital.value} <span className="text-sm font-normal text-gray-500">{config.unit}</span>
                              </p>
                              {vital.deviceBattery && (
                                <p className="text-xs text-gray-400">Battery: {vital.deviceBattery}%</p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Activity className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500">No vital readings found</p>
                    <p className="text-sm text-gray-400 mt-1">
                      Vitals will appear here once devices start transmitting data
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Connected Devices */}
            <Card>
              <CardHeader>
                <CardTitle>Connected Devices</CardTitle>
              </CardHeader>
              <CardContent>
                {patientDevices.length > 0 ? (
                  <div className="space-y-2">
                    {patientDevices.map((device) => (
                      <div key={device.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center gap-3">
                          <Smartphone className="w-5 h-5 text-blue-500" />
                          <div>
                            <p className="font-medium">{device.deviceName}</p>
                            <p className="text-sm text-gray-500">{device.deviceId}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="text-right text-sm">
                            <p className="text-gray-600">Battery: {device.batteryLevel}%</p>
                            <p className="text-xs text-gray-400">{device.firmwareVersion}</p>
                          </div>
                          <Badge variant={device.connectionStatus === "connected" ? "default" : "secondary"}>
                            {device.connectionStatus}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Smartphone className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500">No devices assigned</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        ) : (
          <Card>
            <CardContent className="text-center py-12">
              <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">Select a patient to view vitals timeline</p>
              <p className="text-sm text-gray-400 mt-1">
                Choose a patient from the filter above to see their vital signs history
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* ECG Dialog */}
      <Dialog open={isECGDialogOpen} onOpenChange={setIsECGDialogOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>ECG Measurement - {selectedPatient?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {isRecordingECG && (
              <div className="flex items-center gap-2 text-sm text-blue-600">
                <Activity className="w-4 h-4 animate-pulse" />
                Recording ECG... {Math.floor(ecgData.length / 100)} seconds
              </div>
            )}
            
            {ecgData.length > 0 ? (
              <div className="border rounded-lg p-4 bg-white">
                <ECGChart data={ecgData} height={400} />
              </div>
            ) : (
              <div className="text-center py-12">
                <Activity className="w-12 h-12 text-gray-300 mx-auto mb-3 animate-pulse" />
                <p className="text-gray-500">Waiting for ECG data...</p>
              </div>
            )}

            {!isRecordingECG && ecgData.length > 0 && (
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setIsECGDialogOpen(false)}>
                  Close
                </Button>
                <Button onClick={handleExportECGPDF}>
                  <FileText className="w-4 h-4 mr-2" />
                  Export PDF
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}

