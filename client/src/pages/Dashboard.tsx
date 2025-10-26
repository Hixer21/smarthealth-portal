import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { RefreshCw, UserPlus, Users, Smartphone, AlertTriangle, Activity, Heart, Droplet, Thermometer, Wind, TrendingUp } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";

export default function Dashboard() {
  const { data: stats, refetch: refetchStats, isLoading: statsLoading } = trpc.dashboard.stats.useQuery();
  const { data: alerts } = trpc.alerts.getUnresolved.useQuery();

  // Mock live vital signs data (will be replaced with real-time BLE data)
  const liveVitals = [
    {
      icon: Heart,
      label: "Heart Rate",
      value: "72",
      unit: "bpm",
      normal: "60-100",
      status: "normal",
      change: "+4 bpm",
      battery: 85,
      lastUpdate: "1:55:35 PM",
      color: "text-red-500",
      bgColor: "bg-red-50",
    },
    {
      icon: Droplet,
      label: "Blood Pressure",
      value: "120/80",
      unit: "mmHg",
      normal: "120/80",
      status: "normal",
      change: "+2 mmHg",
      battery: 92,
      lastUpdate: "1:55:35 PM",
      color: "text-blue-500",
      bgColor: "bg-blue-50",
    },
    {
      icon: Thermometer,
      label: "Temperature",
      value: "98.6",
      unit: "°F",
      normal: "97-99°F",
      status: "normal",
      change: "+0.2 °F",
      battery: 45,
      lastUpdate: "1:55:35 PM",
      color: "text-orange-500",
      bgColor: "bg-orange-50",
    },
    {
      icon: Wind,
      label: "SpO2",
      value: "98",
      unit: "%",
      normal: "95-100%",
      status: "normal",
      change: "+1 %",
      battery: 78,
      lastUpdate: "1:55:35 PM",
      color: "text-green-500",
      bgColor: "bg-green-50",
    },
  ];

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
            <Button variant="outline" size="sm" onClick={() => refetchStats()}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
            <Button size="sm">
              <UserPlus className="w-4 h-4 mr-2" />
              Add Patient
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">
                Total Patients
              </CardTitle>
              <Users className="w-4 h-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats?.totalPatients || 0}</div>
              <p className="text-xs text-gray-500 mt-1">Active monitoring</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">
                Connected Devices
              </CardTitle>
              <Smartphone className="w-4 h-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">
                {stats?.connectedDevices || 0}
              </div>
              <p className="text-xs text-gray-500 mt-1">of {stats?.connectedDevices || 0} total devices</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">
                Active Alerts
              </CardTitle>
              <AlertTriangle className="w-4 h-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-red-600">
                {stats?.activeAlerts || 0}
              </div>
              <p className="text-xs text-gray-500 mt-1">Require attention</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">
                Recent Readings
              </CardTitle>
              <Activity className="w-4 h-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats?.recentReadings || 0}</div>
              <p className="text-xs text-gray-500 mt-1">Last 24 hours</p>
            </CardContent>
          </Card>
        </div>

        {/* Live Vital Signs */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Live Vital Signs</h2>
            <Button variant="outline" size="sm">
              View Timeline
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {liveVitals.map((vital) => {
              const Icon = vital.icon;
              return (
                <Card key={vital.label} className="relative overflow-hidden">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className={`p-2 rounded-lg ${vital.bgColor}`}>
                        <Icon className={`w-5 h-5 ${vital.color}`} />
                      </div>
                      <span className="text-xs text-gray-500 flex items-center gap-1">
                        <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                        {vital.battery}%
                      </span>
                    </div>
                    <CardTitle className="text-sm font-medium text-gray-600 mt-3">
                      {vital.label}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-bold">{vital.value}</span>
                      <span className="text-sm text-gray-500">{vital.unit}</span>
                      <TrendingUp className="w-4 h-4 text-green-500 ml-auto" />
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-gray-500">Normal: {vital.normal}</span>
                        <span className="px-2 py-0.5 bg-green-100 text-green-700 rounded-full font-medium">
                          {vital.status.charAt(0).toUpperCase() + vital.status.slice(1)}
                        </span>
                      </div>
                      
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs text-gray-500">
                          <span>Change from previous:</span>
                          <span className="text-green-600 font-medium">{vital.change}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs text-gray-500">
                          <span>Device Battery</span>
                          <span>{vital.battery}%</span>
                        </div>
                        <Progress value={vital.battery} className="h-1" />
                      </div>
                      
                      <div className="text-xs text-gray-400 pt-1">
                        Last: {vital.lastUpdate}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Recent Alerts and Readings */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Alerts */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Recent Alerts</CardTitle>
              <Button variant="ghost" size="sm">View All</Button>
            </CardHeader>
            <CardContent>
              {alerts && alerts.length > 0 ? (
                <div className="space-y-3">
                  {alerts.slice(0, 5).map((alert) => (
                    <div key={alert.id} className="flex items-start gap-3 p-3 bg-red-50 rounded-lg">
                      <AlertTriangle className="w-5 h-5 text-red-500 mt-0.5" />
                      <div className="flex-1">
                        <p className="text-sm font-medium">{alert.message}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          {new Date(alert.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <AlertTriangle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">No active alerts</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Readings */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Recent Readings</CardTitle>
              <Button variant="ghost" size="sm">View Timeline</Button>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12">
                <Activity className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">No recent readings</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}

