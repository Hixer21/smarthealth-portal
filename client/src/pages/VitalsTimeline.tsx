import { useState } from "react";
import { trpc } from "@/lib/trpc";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Activity, Heart, Droplet, Thermometer, Wind, Download, Calendar, Smartphone } from "lucide-react";

export default function VitalsTimeline() {
  const [selectedPatientId, setSelectedPatientId] = useState<number | null>(null);
  const [selectedVitalType, setSelectedVitalType] = useState<string>("all");
  const [dateRange, setDateRange] = useState<string>("7days");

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
                <Button variant="outline" size="sm">
                  <Download className="w-4 h-4 mr-2" />
                  Export Data
                </Button>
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
    </DashboardLayout>
  );
}

