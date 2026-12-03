import os from 'node:os';

export function getLanIpv4Addresses(): string[] {
  const interfaces = os.networkInterfaces();
  const ips: string[] = [];

  for (const entries of Object.values(interfaces)) {
    if (!entries) continue;
    for (const entry of entries) {
      if (entry.family === 'IPv4' && !entry.internal) {
        ips.push(entry.address);
      }
    }
  }

  // Prioritize common home Wi-Fi subnets (192.168.x.x) first
  ips.sort((a, b) => {
    const aHome = a.startsWith('192.168.') ? 0 : 1;
    const bHome = b.startsWith('192.168.') ? 0 : 1;
    return aHome - bHome;
  });

  return ips;
}
