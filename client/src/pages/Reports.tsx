import { useState } from "react";
import { trpc } from "@/lib/trpc";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { 
  FileText, 
  Download, 
  Search, 
  Activity,
  Heart,
  Droplet,
  Thermometer,
  Wind,
  Calendar,
  User
} from "lucide-react";
import { toast } from "sonner";

export default function Reports() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPatient, setSelectedPatient] = useState<string>("all");
  const [selectedVitalType, setSelectedVitalType] = useState<string>("all");

  const { data: patients } = trpc.patients.list.useQuery();
  const { data: allVitals, isLoading } = trpc.vitals.list.useQuery();

  // Filter vitals based on search and filters
  const filteredVitals = allVitals?.filter((vital: any) => {
    const patient = patients?.find(p => p.id === vital.patientId);
    const patientName = patient?.name?.toLowerCase() || "";
    const searchLower = searchQuery.toLowerCase();

    const matchesSearch = 
      patientName.includes(searchLower) ||
      vital.vitalType.toLowerCase().includes(searchLower) ||
      vital.value.toLowerCase().includes(searchLower);

    const matchesPatient = 
      selectedPatient === "all" || 
      vital.patientId === parseInt(selectedPatient);

    const matchesVitalType = 
      selectedVitalType === "all" || 
      vital.vitalType === selectedVitalType;

    return matchesSearch && matchesPatient && matchesVitalType;
  }) || [];

  // Sort by timestamp (newest first)
  const sortedVitals = [...filteredVitals].sort((a, b) => 
    new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  const getVitalIcon = (type: string) => {
    switch (type) {
      case "heartRate":
        return <Heart className="w-4 h-4 text-red-500" />;
      case "bloodPressure":
        return <Droplet className="w-4 h-4 text-blue-500" />;
      case "temperature":
        return <Thermometer className="w-4 h-4 text-orange-500" />;
      case "spO2":
        return <Wind className="w-4 h-4 text-green-500" />;
      default:
        return <Activity className="w-4 h-4 text-gray-500" />;
    }
  };

  const getVitalLabel = (type: string) => {
    switch (type) {
      case "heartRate":
        return "Heart Rate";
      case "bloodPressure":
        return "Blood Pressure";
      case "temperature":
        return "Temperature";
      case "spO2":
        return "SpO2";
      default:
        return type;
    }
  };

  const getVitalUnit = (type: string) => {
    switch (type) {
      case "heartRate":
        return "bpm";
      case "bloodPressure":
        return "mmHg";
      case "temperature":
        return "°F";
      case "spO2":
        return "%";
      default:
        return "";
    }
  };

  const handleExport = () => {
    if (sortedVitals.length === 0) {
      toast.error("No data to export");
      return;
    }

    // Create CSV content
    const headers = ["Date", "Time", "Patient", "Vital Type", "Value", "Device Battery"];
    const rows = sortedVitals.map(vital => {
      const patient = patients?.find(p => p.id === vital.patientId);
      const date = new Date(vital.timestamp);
      return [
        date.toLocaleDateString(),
        date.toLocaleTimeString(),
        patient?.name || "Unknown",
        getVitalLabel(vital.vitalType),
        `${vital.value} ${getVitalUnit(vital.vitalType)}`,
        vital.deviceBattery ? `${vital.deviceBattery}%` : "N/A"
      ];
    });

    const csvContent = [
      headers.join(","),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(","))
    ].join("\n");

    // Download CSV
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `vitals-report-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);

    toast.success("Report exported successfully");
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Reports</h1>
            <p className="text-gray-500 mt-1">View and export all vital signs history</p>
          </div>
          <Button onClick={handleExport} disabled={sortedVitals.length === 0}>
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">Total Records</CardTitle>
              <FileText className="w-4 h-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{allVitals?.length || 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">Filtered Records</CardTitle>
              <Activity className="w-4 h-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{sortedVitals.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">Patients</CardTitle>
              <User className="w-4 h-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{patients?.length || 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">Today's Records</CardTitle>
              <Calendar className="w-4 h-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {allVitals?.filter((v: any) => {
                  const today = new Date().toDateString();
                  return new Date(v.timestamp).toDateString() === today;
                }).length || 0}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Search by patient name, vital type, or value..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>

              {/* Patient Filter */}
              <Select value={selectedPatient} onValueChange={setSelectedPatient}>
                <SelectTrigger>
                  <SelectValue placeholder="All Patients" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Patients</SelectItem>
                  {patients?.map((patient) => (
                    <SelectItem key={patient.id} value={patient.id.toString()}>
                      {patient.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Vital Type Filter */}
              <Select value={selectedVitalType} onValueChange={setSelectedVitalType}>
                <SelectTrigger>
                  <SelectValue placeholder="All Vital Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Vital Types</SelectItem>
                  <SelectItem value="heartRate">Heart Rate</SelectItem>
                  <SelectItem value="bloodPressure">Blood Pressure</SelectItem>
                  <SelectItem value="temperature">Temperature</SelectItem>
                  <SelectItem value="spO2">SpO2</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Vitals Table */}
        <Card>
          <CardHeader>
            <CardTitle>Vitals History</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-12">
                <Activity className="w-12 h-12 text-gray-300 mx-auto mb-3 animate-pulse" />
                <p className="text-gray-500">Loading vitals data...</p>
              </div>
            ) : sortedVitals.length > 0 ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date & Time</TableHead>
                      <TableHead>Patient</TableHead>
                      <TableHead>Vital Type</TableHead>
                      <TableHead>Value</TableHead>
                      <TableHead>Device Battery</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedVitals.map((vital) => {
                      const patient = patients?.find(p => p.id === vital.patientId);
                      const date = new Date(vital.timestamp);
                      
                      return (
                        <TableRow key={vital.id}>
                          <TableCell>
                            <div className="flex flex-col">
                              <span className="font-medium">{date.toLocaleDateString()}</span>
                              <span className="text-sm text-gray-500">{date.toLocaleTimeString()}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                                <span className="text-sm font-semibold text-blue-600">
                                  {patient?.name?.charAt(0) || "?"}
                                </span>
                              </div>
                              <span className="font-medium">{patient?.name || "Unknown"}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {getVitalIcon(vital.vitalType)}
                              <span>{getVitalLabel(vital.vitalType)}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className="font-semibold">
                              {vital.value} {getVitalUnit(vital.vitalType)}
                            </span>
                          </TableCell>
                          <TableCell>
                            {vital.deviceBattery ? (
                              <Badge variant={vital.deviceBattery < 20 ? "destructive" : "secondary"}>
                                {vital.deviceBattery}%
                              </Badge>
                            ) : (
                              <span className="text-gray-400">N/A</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge variant="default">Recorded</Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-12">
                <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">No vitals records found</p>
                <p className="text-sm text-gray-400 mt-1">
                  {searchQuery || selectedPatient !== "all" || selectedVitalType !== "all"
                    ? "Try adjusting your filters"
                    : "Vitals will appear here once devices start transmitting data"}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}

