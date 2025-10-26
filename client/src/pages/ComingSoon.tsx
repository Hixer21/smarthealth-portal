import DashboardLayout from "@/components/DashboardLayout";

export default function ComingSoon() {
  return (
    <DashboardLayout>
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <h1 className="text-4xl font-bold mb-4">Coming Soon</h1>
          <p className="text-gray-600 text-lg">Patient management feature is under development</p>
        </div>
      </div>
    </DashboardLayout>
  );
}

