import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface ECGChartProps {
  data: number[];
  width?: number;
  height?: number;
}

export default function ECGChart({ data, width, height = 300 }: ECGChartProps) {
  // Convert ECG data array to chart format
  const chartData = data.map((value, index) => ({
    time: index,
    voltage: value,
  }));

  return (
    <ResponsiveContainer width={width || "100%"} height={height}>
      <LineChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
        <XAxis 
          dataKey="time" 
          label={{ value: 'Time (ms)', position: 'insideBottom', offset: -5 }}
          stroke="#666"
        />
        <YAxis 
          label={{ value: 'Voltage (mV)', angle: -90, position: 'insideLeft' }}
          stroke="#666"
        />
        <Tooltip 
          contentStyle={{ backgroundColor: '#fff', border: '1px solid #ccc' }}
          labelFormatter={(value) => `Time: ${value}ms`}
          formatter={(value: any) => [`${value} mV`, 'Voltage']}
        />
        <Line 
          type="monotone" 
          dataKey="voltage" 
          stroke="#ef4444" 
          strokeWidth={1.5}
          dot={false}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

