import { trpc } from "@/lib/trpc";
import { useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, UserPlus, Users, Smartphone, AlertTriangle, Activity, Heart, Droplet, Thermometer, Wind } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import { useLocation } from "wouter";

// AI Danger Detection Function
function analyzePatientVitals(vitals: any[]) {
  const dangerSignals = [];
  
  // Get latest vitals by type
  const latestVitals = vitals.reduce((acc, vital) => {
    if (!acc[vital.vitalType] || new Date(vital.timestamp) > new Date(acc[vital.vitalType].timestamp)) {
      acc[vital.vitalType] = vital;
    }
    return acc;
  }, {} as Record<string, any>);

  // Heart Rate Analysis
  if (latestVitals.heartRate) {
    const hr = parseInt(latestVitals.heartRate.value);
    if (hr < 50) {
      dangerSignals.push({ type: "critical", message: "Critically low heart rate (Bradycardia)" });
    } else if (hr < 60) {
      dangerSignals.push({ type: "warning", message: "Low heart rate" });
    } else if (hr > 120) {
      dangerSignals.push({ type: "critical", message: "Critically high heart rate (Tachycardia)" });
    } else if (hr > 100) {
      dangerSignals.push({ type: "warning", message: "Elevated heart rate" });
    }
  }

  // Blood Pressure Analysis
  if (latestVitals.bloodPressure) {
    const [systolic, diastolic] = latestVitals.bloodPressure.value.split('/').map((v: string) => parseInt(v));
    if (systolic >= 180 || diastolic >= 120) {
      dangerSignals.push({ type: "critical", message: "Hypertensive crisis" });
    } else if (systolic >= 140 || diastolic >= 90) {
      dangerSignals.push({ type: "warning", message: "High blood pressure" });
    } else if (systolic < 90 || diastolic < 60) {
      dangerSignals.push({ type: "warning", message: "Low blood pressure" });
    }
  }

  // Temperature Analysis
  if (latestVitals.temperature) {
    const temp = parseFloat(latestVitals.temperature.value);
    if (temp >= 103) {
      dangerSignals.push({ type: "critical", message: "High fever" });
    } else if (temp >= 100.4) {
      dangerSignals.push({ type: "warning", message: "Fever detected" });
    } else if (temp < 95) {
      dangerSignals.push({ type: "critical", message: "Hypothermia risk" });
    }
  }

  // SpO2 Analysis
  if (latestVitals.spO2) {
    const spo2 = parseInt(latestVitals.spO2.value);
    if (spo2 < 90) {
      dangerSignals.push({ type: "critical", message: "Critically low oxygen saturation" });
    } else if (spo2 < 95) {
      dangerSignals.push({ type: "warning", message: "Low oxygen saturation" });
    }
  }

  return dangerSignals;
}

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const navigate = (path: string) => setLocation(path);
  const { data: stats, refetch: refetchStats, isLoading: statsLoading } = trpc.dashboard.stats.useQuery();
  const { data: alerts } = trpc.alerts.getUnresolved.useQuery();
  const { data: patients } = trpc.patients.list.useQuery();
  const { data: devices } = trpc.devices.list.useQuery();
  
  // Get vitals for all patients
  // Fetch all vitals for all patients
  const { data: allVitals, refetch: refetchVitals } = trpc.vitals.list.useQuery();

  // Auto-refresh vitals every 5 seconds for real-time updates
  useEffect(() => {
    const interval = setInterval(() => {
      refetchStats();
      refetchVitals();
    }, 5000); // 5 seconds
    
    return () => clearInterval(interval);
  }, [refetchStats, refetchVitals]);

  const patientsWithVitals = patients?.map(patient => {
    const patientDevices = devices?.filter(d => d.patientId === patient.id) || [];
    // Get vitals for this specific patient
    const patientVitals = allVitals?.filter(v => v.patientId === patient.id) || [];
    
    return {
      ...patient,
      devices: patientDevices,
      vitals: patientVitals,
      dangerLevel: "safe" as "safe" | "warning" | "critical"
    };
  }) || [];

  // Analyze each patient for danger
  const patientsWithDanger = patientsWithVitals.map(patient => {
    const dangerSignals = analyzePatientVitals(patient.vitals);
    const hasCritical = dangerSignals.some(s => s.type === "critical");
    const hasWarning = dangerSignals.some(s => s.type === "warning");
    
    return {
      ...patient,
      dangerLevel: hasCritical ? "critical" : hasWarning ? "warning" : "safe",
      dangerSignals
    };
  });

  const criticalPatients = patientsWithDanger.filter(p => p.dangerLevel === "critical");
  const warningPatients = patientsWithDanger.filter(p => p.dangerLevel === "warning");

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Dashboard</h1>
            <p className="text-gray-500 mt-1">Monitor all patients and devices in real-time</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => refetchStats()}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
            <Button onClick={() => navigate("/patients")}>
              <UserPlus className="w-4 h-4 mr-2" />
              Add Patient
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Total Patients</CardTitle>
              <Users className="w-4 h-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.totalPatients || 0}</div>
              <p className="text-xs text-gray-500 mt-1">Active monitoring</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Connected Devices</CardTitle>
              <Smartphone className="w-4 h-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{stats?.connectedDevices || 0}</div>
              <p className="text-xs text-gray-500 mt-1">of {devices?.length || 0} total devices</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Active Alerts</CardTitle>
              <AlertTriangle className="w-4 h-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{alerts?.length || 0}</div>
              <p className="text-xs text-gray-500 mt-1">Require attention</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Recent Readings</CardTitle>
              <Activity className="w-4 h-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.recentReadings || 0}</div>
              <p className="text-xs text-gray-500 mt-1">Last 24 hours</p>
            </CardContent>
          </Card>
        </div>

        {/* Patient Cards */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold">Patient Monitoring</h2>
            <Button variant="link" onClick={() => navigate("/vitals-timeline")}>
              View Timeline
            </Button>
          </div>

          {patientsWithDanger.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {patientsWithDanger.map((patient) => (
                <Card key={patient.id} className={`${
                  patient.dangerLevel === "critical" ? "border-red-500 border-2" :
                  patient.dangerLevel === "warning" ? "border-yellow-500 border-2" :
                  ""
                }`}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                          <span className="text-blue-600 font-semibold text-lg">
                            {patient.name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <CardTitle className="text-lg">{patient.name}</CardTitle>
                          <p className="text-sm text-gray-500">
                            {patient.age ? `${patient.age} years` : "Age N/A"} • {patient.gender || "N/A"}
                          </p>
                        </div>
                      </div>
                      {patient.dangerLevel !== "safe" && (
                        <Badge variant={patient.dangerLevel === "critical" ? "destructive" : "default"} className={
                          patient.dangerLevel === "warning" ? "bg-yellow-500" : ""
                        }>
                          {patient.dangerLevel === "critical" ? "CRITICAL" : "WARNING"}
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {/* Danger Signals */}
                    {patient.dangerSignals.length > 0 && (
                      <div className="space-y-1 pb-3 border-b">
                        {patient.dangerSignals.map((signal, idx) => (
                          <div key={idx} className={`flex items-center gap-2 text-sm ${
                            signal.type === "critical" ? "text-red-600" : "text-yellow-600"
                          }`}>
                            <AlertTriangle className="w-4 h-4" />
                            <span>{signal.message}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Vital Signs Grid or No Device Message */}
                    {patient.devices.length === 0 ? (
                      <div className="text-center py-6 bg-gray-50 rounded-lg">
                        <Smartphone className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                        <p className="text-sm text-gray-500">No devices assigned</p>
                        <p className="text-xs text-gray-400 mt-1">Assign a device to start monitoring vitals</p>
                      </div>
                    ) : patient.vitals.length === 0 ? (
                      <div className="text-center py-6 bg-gray-50 rounded-lg">
                        <Activity className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                        <p className="text-sm text-gray-500">No vitals data yet</p>
                        <p className="text-xs text-gray-400 mt-1">Waiting for device to send data...</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-3">
                        {/* Get latest vital for each type */}
                        {(() => {
                          const latestVitals = patient.vitals.reduce((acc: any, vital: any) => {
                            if (!acc[vital.vitalType] || new Date(vital.timestamp) > new Date(acc[vital.vitalType].timestamp)) {
                              acc[vital.vitalType] = vital;
                            }
                            return acc;
                          }, {});

                          return (
                            <>
                              {/* Heart Rate */}
                              <div className="flex items-center gap-2 p-2 bg-red-50 rounded-lg">
                                <Heart className="w-4 h-4 text-red-500" />
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs text-gray-600">Heart Rate</p>
                                  <p className="text-sm font-semibold truncate">
                                    {latestVitals.heartRate?.value || '--'}
                                    <span className="text-xs font-normal ml-1">bpm</span>
                                  </p>
                                  {latestVitals.heartRate && (
                                    <p className="text-xs text-gray-400">
                                      {new Date(latestVitals.heartRate.timestamp).toLocaleTimeString()}
                                    </p>
                                  )}
                                </div>
                              </div>

                              {/* Blood Pressure */}
                              <div className="flex items-center gap-2 p-2 bg-blue-50 rounded-lg">
                                <Droplet className="w-4 h-4 text-blue-500" />
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs text-gray-600">Blood Pressure</p>
                                  <p className="text-sm font-semibold truncate">
                                    {latestVitals.bloodPressure?.value || '--'}
                                    <span className="text-xs font-normal ml-1">mmHg</span>
                                  </p>
                                  {latestVitals.bloodPressure && (
                                    <p className="text-xs text-gray-400">
                                      {new Date(latestVitals.bloodPressure.timestamp).toLocaleTimeString()}
                                    </p>
                                  )}
                                </div>
                              </div>

                              {/* Temperature */}
                              <div className="flex items-center gap-2 p-2 bg-orange-50 rounded-lg">
                                <Thermometer className="w-4 h-4 text-orange-500" />
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs text-gray-600">Temperature</p>
                                  <p className="text-sm font-semibold truncate">
                                    {latestVitals.temperature?.value || '--'}
                                    <span className="text-xs font-normal ml-1">°F</span>
                                  </p>
                                  {latestVitals.temperature && (
                                    <p className="text-xs text-gray-400">
                                      {new Date(latestVitals.temperature.timestamp).toLocaleTimeString()}
                                    </p>
                                  )}
                                </div>
                              </div>

                              {/* SpO2 */}
                              <div className="flex items-center gap-2 p-2 bg-green-50 rounded-lg">
                                <Wind className="w-4 h-4 text-green-500" />
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs text-gray-600">SpO2</p>
                                  <p className="text-sm font-semibold truncate">
                                    {latestVitals.spO2?.value || '--'}
                                    <span className="text-xs font-normal ml-1">%</span>
                                  </p>
                                  {latestVitals.spO2 && (
                                    <p className="text-xs text-gray-400">
                                      {new Date(latestVitals.spO2.timestamp).toLocaleTimeString()}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </>
                          );
                        })()}
                      </div>
                    )}

                    {/* Device Info */}
                    <div className="flex items-center gap-2 text-sm text-gray-600 pt-2 border-t">
                      <Smartphone className="w-4 h-4" />
                      <span>{patient.devices.length} device(s) connected</span>
                    </div>

                    {/* Status */}
                    <div className="flex items-center justify-between">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        patient.status === "active" ? "bg-green-100 text-green-700" :
                        patient.status === "critical" ? "bg-red-100 text-red-700" :
                        "bg-gray-100 text-gray-700"
                      }`}>
                        {patient.status.toUpperCase()}
                      </span>
                      <Button variant="outline" size="sm" onClick={() => navigate(`/vitals-timeline?patient=${patient.id}`)}>
                        View Timeline
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="text-center py-12">
                <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">No patients found</p>
                <p className="text-sm text-gray-400 mt-1">Add patients to start monitoring</p>
                <Button className="mt-4" onClick={() => navigate("/patients")}>
                  <UserPlus className="w-4 h-4 mr-2" />
                  Add Patient
                </Button>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Recent Alerts */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Recent Alerts</CardTitle>
              <Button variant="link" onClick={() => navigate("/alerts")}>
                View All
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {alerts && alerts.length > 0 ? (
              <div className="space-y-2">
                {alerts.slice(0, 5).map((alert) => (
                  <div key={alert.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <AlertTriangle className={`w-5 h-5 ${
                        alert.alertType === "critical" ? "text-red-500" : "text-yellow-500"
                      }`} />
                      <div>
                        <p className="font-medium">{alert.message}</p>
                        <p className="text-sm text-gray-500">
                          {alert.vitalType} • {new Date(alert.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <Badge variant={alert.alertType === "critical" ? "destructive" : "default"}>
                      {alert.alertType.toUpperCase()}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <AlertTriangle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">No active alerts</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}

