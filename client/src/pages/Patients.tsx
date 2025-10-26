import { useState } from "react";
import { trpc } from "@/lib/trpc";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { UserPlus, Search, Users, Activity, AlertTriangle, Smartphone, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

export default function Patients() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isManageDevicesOpen, setIsManageDevicesOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<any>(null);
  
  const { data: patients, refetch } = trpc.patients.list.useQuery();
  const { data: allDevices } = trpc.devices.list.useQuery();
  const assignDevice = trpc.devices.assignToPatient.useMutation();
  
  const [selectedDevices, setSelectedDevices] = useState<number[]>([]);
  
  // Get available devices (not assigned to any patient)
  const availableDevices = allDevices?.filter(d => !d.patientId) || [];
  const createPatient = trpc.patients.create.useMutation({
    onSuccess: async (result) => {
      // Assign selected devices to the new patient
      if (selectedDevices.length > 0 && result.id) {
        for (const deviceId of selectedDevices) {
          await assignDevice.mutateAsync({
            deviceId,
            patientId: result.id,
          });
        }
      }
      
      toast.success("Patient added successfully");
      refetch();
      setSelectedDevices([]);
      setIsAddDialogOpen(false);
    },
    onError: (error) => {
      toast.error("Failed to add patient: " + error.message);
    },
  });

  const filteredPatients = patients?.filter((patient) =>
    patient.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    patient.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    createPatient.mutate({
      name: formData.get("name") as string,
      age: formData.get("age") ? parseInt(formData.get("age") as string) : undefined,
      gender: formData.get("gender") as "male" | "female" | "other" | undefined,
      email: formData.get("email") as string || undefined,
      phone: formData.get("phone") as string || undefined,
      address: formData.get("address") as string || undefined,
      medicalHistory: formData.get("medicalHistory") as string || undefined,
    });
  };

  const activeCount = patients?.filter(p => p.status === "active").length || 0;
  const criticalCount = patients?.filter(p => p.status === "critical").length || 0;

  return (
    <DashboardLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Patient Management</h1>
            <p className="text-gray-500 mt-1">Manage patient profiles and monitoring settings</p>
          </div>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <UserPlus className="w-4 h-4 mr-2" />
                Add Patient
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Add New Patient</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Name *</Label>
                    <Input id="name" name="name" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="age">Age</Label>
                    <Input id="age" name="age" type="number" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="gender">Gender</Label>
                    <Select name="gender">
                      <SelectTrigger>
                        <SelectValue placeholder="Select gender" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" name="email" type="email" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone</Label>
                    <Input id="phone" name="phone" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="address">Address</Label>
                    <Input id="address" name="address" />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="medicalHistory">Medical History</Label>
                  <Textarea id="medicalHistory" name="medicalHistory" rows={3} />
                </div>

                {/* Device Assignment */}
                <div className="space-y-2">
                  <Label>Assign Devices</Label>
                  <div className="border rounded-lg p-4 space-y-2 max-h-48 overflow-y-auto">
                    {availableDevices.length > 0 ? (
                      availableDevices.map((device) => (
                        <div key={device.id} className="flex items-center space-x-2">
                          <Checkbox
                            id={`device-${device.id}`}
                            checked={selectedDevices.includes(device.id)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setSelectedDevices([...selectedDevices, device.id]);
                              } else {
                                setSelectedDevices(selectedDevices.filter(id => id !== device.id));
                              }
                            }}
                          />
                          <label
                            htmlFor={`device-${device.id}`}
                            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer flex-1"
                          >
                            {device.deviceName} ({device.deviceId})
                            <span className="text-xs text-gray-500 ml-2">
                              Battery: {device.batteryLevel}%
                            </span>
                          </label>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-gray-500 text-center py-4">
                        No available devices. Please register devices first.
                      </p>
                    )}
                  </div>
                  <p className="text-xs text-gray-500">
                    {selectedDevices.length} device(s) selected
                  </p>
                </div>

                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createPatient.isPending}>
                    {createPatient.isPending ? "Adding..." : "Add Patient"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">Total Patients</CardTitle>
              <Users className="w-4 h-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{patients?.length || 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">Active Monitoring</CardTitle>
              <Activity className="w-4 h-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{activeCount}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">Critical Status</CardTitle>
              <AlertTriangle className="w-4 h-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{criticalCount}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">Avg Age</CardTitle>
              <Users className="w-4 h-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">0</div>
            </CardContent>
          </Card>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            placeholder="Search patients by name or ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Patients List */}
        <Card>
          <CardHeader>
            <CardTitle>Patients ({filteredPatients?.length || 0})</CardTitle>
          </CardHeader>
          <CardContent>
            {filteredPatients && filteredPatients.length > 0 ? (
              <div className="space-y-2">
                {filteredPatients.map((patient) => (
                  <div
                    key={patient.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                        <span className="text-blue-600 font-semibold text-lg">
                          {patient.name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-semibold">{patient.name}</h3>
                        <p className="text-sm text-gray-500">
                          {patient.age ? `${patient.age} years old` : "Age not specified"} • {patient.gender || "Gender not specified"}
                        </p>
                        {patient.email && (
                          <p className="text-xs text-gray-400">{patient.email}</p>
                        )}
                        <p className="text-xs text-blue-600 mt-1">
                          {allDevices?.filter(d => d.patientId === patient.id).length || 0} device(s) assigned
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-medium ${
                          patient.status === "active"
                            ? "bg-green-100 text-green-700"
                            : patient.status === "critical"
                            ? "bg-red-100 text-red-700"
                            : "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {patient.status.charAt(0).toUpperCase() + patient.status.slice(1)}
                      </span>
                      <Button variant="outline" size="sm" onClick={() => {
                        setSelectedPatient(patient);
                        setIsManageDevicesOpen(true);
                      }}>
                        Manage Devices
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">
                  {searchQuery ? "No patients found" : "No patients found"}
                </p>
                <p className="text-sm text-gray-400 mt-1">
                  Get started by adding your first patient.
                </p>
                <Button className="mt-4" onClick={() => setIsAddDialogOpen(true)}>
                  <UserPlus className="w-4 h-4 mr-2" />
                  Add Patient
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Manage Devices Dialog */}
      <Dialog open={isManageDevicesOpen} onOpenChange={setIsManageDevicesOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Manage Devices - {selectedPatient?.name}</DialogTitle>
          </DialogHeader>
          <ManageDevicesContent 
            patient={selectedPatient}
            allDevices={allDevices || []}
            onClose={() => {
              setIsManageDevicesOpen(false);
              refetch();
            }}
          />
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}

// Manage Devices Dialog Content Component
function ManageDevicesContent({ patient, allDevices, onClose }: { patient: any, allDevices: any[], onClose: () => void }) {
  const assignDevice = trpc.devices.assignToPatient.useMutation();
  const utils = trpc.useUtils();

  if (!patient) return null;

  const patientDevices = allDevices.filter(d => d.patientId === patient.id);
  const availableDevices = allDevices.filter(d => !d.patientId);

  const handleAssignDevice = async (deviceId: number) => {
    try {
      await assignDevice.mutateAsync({ deviceId, patientId: patient.id });
      toast.success("Device assigned successfully");
      utils.devices.list.invalidate();
      utils.patients.list.invalidate();
    } catch (error) {
      toast.error("Failed to assign device");
    }
  };

  const handleRemoveDevice = async (deviceId: number) => {
    try {
      await assignDevice.mutateAsync({ deviceId, patientId: null });
      toast.success("Device removed successfully");
      utils.devices.list.invalidate();
      utils.patients.list.invalidate();
    } catch (error) {
      toast.error("Failed to remove device");
    }
  };

  return (
    <div className="space-y-6">
      {/* Currently Assigned Devices */}
      <div>
        <h3 className="text-lg font-semibold mb-3">Assigned Devices ({patientDevices.length})</h3>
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
                <div className="flex items-center gap-2">
                  <Badge variant={device.connectionStatus === "connected" ? "default" : "secondary"}>
                    {device.connectionStatus}
                  </Badge>
                  <Button 
                    variant="destructive" 
                    size="sm"
                    onClick={() => handleRemoveDevice(device.id)}
                  >
                    <X className="w-4 h-4 mr-1" />
                    Remove
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 border rounded-lg bg-gray-50">
            <Smartphone className="w-12 h-12 text-gray-300 mx-auto mb-2" />
            <p className="text-gray-500">No devices assigned</p>
          </div>
        )}
      </div>

      {/* Available Devices */}
      <div>
        <h3 className="text-lg font-semibold mb-3">Available Devices ({availableDevices.length})</h3>
        {availableDevices.length > 0 ? (
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {availableDevices.map((device) => (
              <div key={device.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3">
                  <Smartphone className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="font-medium">{device.deviceName}</p>
                    <p className="text-sm text-gray-500">{device.deviceId}</p>
                  </div>
                </div>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => handleAssignDevice(device.id)}
                >
                  Assign
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 border rounded-lg bg-gray-50">
            <Smartphone className="w-12 h-12 text-gray-300 mx-auto mb-2" />
            <p className="text-gray-500">No available devices</p>
            <p className="text-sm text-gray-400 mt-1">All devices are assigned or register new devices</p>
          </div>
        )}
      </div>

      <div className="flex justify-end pt-4 border-t">
        <Button onClick={onClose}>Done</Button>
      </div>
    </div>
  );
}

