export interface VMInstance {
  id: string;
  name: string;
  zone: string;
  status: 'running' | 'stopped' | 'provisioning';
  machineType: string;
  ip: string;
  uptime: string;
  cpu: {
    usage: number;
    cores: number;
  };
  memory: {
    used: number;
    total: number;
    usage: number;
  };
  disk: {
    read: number;
    write: number;
    total: number;
    used: number;
  };
  network: {
    sent: number;
    received: number;
  };
  cost: number;
  cpuHistory: number[];
  memoryHistory: number[];
}

export const generateDemoData = (): VMInstance[] => [
  {
    id: 'vm-1',
    name: 'production-web-01',
    zone: 'us-central1-a',
    status: 'running',
    machineType: 'e2-standard-4',
    ip: '10.128.0.2',
    uptime: '15 days',
    cpu: { usage: 67, cores: 4 },
    memory: { used: 12.4, total: 16, usage: 78 },
    disk: { read: 125.4, write: 89.2, total: 100, used: 45 },
    network: { sent: 45.6, received: 123.4 },
    cost: 152.40,
    cpuHistory: [45, 52, 61, 58, 72, 65, 67, 70, 68, 75, 71, 67],
    memoryHistory: [65, 68, 72, 70, 75, 73, 78, 76, 79, 77, 78, 78],
  },
  {
    id: 'vm-2',
    name: 'production-db-01',
    zone: 'us-central1-b',
    status: 'running',
    machineType: 'n2-standard-8',
    ip: '10.128.0.3',
    uptime: '30 days',
    cpu: { usage: 42, cores: 8 },
    memory: { used: 25.8, total: 32, usage: 81 },
    disk: { read: 456.7, write: 234.1, total: 500, used: 67 },
    network: { sent: 89.3, received: 156.8 },
    cost: 324.50,
    cpuHistory: [38, 42, 45, 48, 52, 49, 44, 41, 43, 40, 42, 42],
    memoryHistory: [75, 77, 78, 80, 79, 81, 82, 80, 81, 82, 81, 81],
  },
  {
    id: 'vm-3',
    name: 'staging-api-01',
    zone: 'us-east1-c',
    status: 'running',
    machineType: 'e2-medium',
    ip: '10.142.0.2',
    uptime: '7 days',
    cpu: { usage: 23, cores: 2 },
    memory: { used: 2.8, total: 4, usage: 70 },
    disk: { read: 12.3, write: 8.7, total: 50, used: 28 },
    network: { sent: 5.6, received: 18.9 },
    cost: 45.20,
    cpuHistory: [15, 18, 22, 25, 28, 24, 21, 19, 20, 22, 23, 23],
    memoryHistory: [60, 62, 65, 68, 70, 69, 71, 70, 72, 71, 70, 70],
  },
  {
    id: 'vm-4',
    name: 'dev-sandbox-01',
    zone: 'us-west1-a',
    status: 'stopped',
    machineType: 'e2-standard-2',
    ip: '10.138.0.2',
    uptime: '0 days',
    cpu: { usage: 0, cores: 2 },
    memory: { used: 0, total: 8, usage: 0 },
    disk: { read: 0, write: 0, total: 100, used: 12 },
    network: { sent: 0, received: 0 },
    cost: 0,
    cpuHistory: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    memoryHistory: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  },
  {
    id: 'vm-5',
    name: 'ml-training-01',
    zone: 'europe-west4-a',
    status: 'provisioning',
    machineType: 'a2-highgpu-1g',
    ip: '10.164.0.2',
    uptime: '0 days',
    cpu: { usage: 12, cores: 12 },
    memory: { used: 42.5, total: 85, usage: 50 },
    disk: { read: 89.1, write: 45.6, total: 1000, used: 15 },
    network: { sent: 123.4, received: 234.5 },
    cost: 892.00,
    cpuHistory: [5, 8, 12, 15, 14, 12, 10, 11, 12, 13, 12, 12],
    memoryHistory: [20, 30, 40, 45, 48, 50, 52, 50, 51, 50, 50, 50],
  },
];

export const formatBytes = (mb: number): string => {
  if (mb >= 1024) return `${(mb / 1024).toFixed(1)} GB`;
  return `${mb.toFixed(1)} MB`;
};

export const formatNumber = (num: number): string => {
  return new Intl.NumberFormat('en-US').format(num);
};

export const getStatusColor = (status: string): string => {
  switch (status) {
    case 'running': return 'bg-emerald-400';
    case 'stopped': return 'bg-rose-400';
    case 'provisioning': return 'bg-amber-400';
    default: return 'bg-slate-400';
  }
};

export const getMetricColor = (value: number): string => {
  if (value >= 80) return 'text-rose-400';
  if (value >= 60) return 'text-amber-400';
  return 'text-emerald-400';
};
