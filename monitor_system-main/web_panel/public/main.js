// Shared ECharts theme config for Dark Mode
const chartTheme = {
    textStyle: { fontFamily: 'Inter, sans-serif' },
    tooltip: { trigger: 'axis', backgroundColor: 'rgba(20, 24, 36, 0.8)', borderColor: 'rgba(255,255,255,0.1)', textStyle: { color: '#fff' } },
    legend: { textStyle: { color: '#94a3b8' } },
    xAxis: { type: 'time', splitLine: { show: false }, axisLine: { lineStyle: { color: '#334155' } }, axisLabel: { color: '#94a3b8' } },
    yAxis: { type: 'value', splitLine: { lineStyle: { color: '#1e293b', type: 'dashed' } }, axisLabel: { color: '#94a3b8' } },
};

// Initialize Charts
const cpuChart = echarts.init(document.getElementById('cpu-chart'));
const memChart = echarts.init(document.getElementById('mem-chart'));
const netChart = echarts.init(document.getElementById('net-chart'));
const loadChart = echarts.init(document.getElementById('load-chart'));

// Chart Options Setup
cpuChart.setOption({
    ...chartTheme,
    color: ['#00f0ff', '#b026ff', '#10b981'],
    series: [
        { name: 'Total', type: 'line', smooth: true, showSymbol: false, areaStyle: { opacity: 0.1 } },
        { name: 'User', type: 'line', smooth: true, showSymbol: false },
        { name: 'System', type: 'line', smooth: true, showSymbol: false }
    ]
});

memChart.setOption({
    ...chartTheme,
    color: ['#f59e0b', '#3b82f6'],
    yAxis: { ...chartTheme.yAxis, max: 100, axisLabel: { formatter: '{value} %' } },
    series: [
        { name: 'Memory Used %', type: 'line', smooth: true, showSymbol: false, areaStyle: { opacity: 0.2 } }
    ]
});

netChart.setOption({
    ...chartTheme,
    color: ['#10b981', '#ef4444'],
    yAxis: { ...chartTheme.yAxis, name: 'kB/s' },
    series: [
        { name: 'Recv (kB/s)', type: 'line', smooth: true, showSymbol: false },
        { name: 'Send (kB/s)', type: 'line', smooth: true, showSymbol: false }
    ]
});

loadChart.setOption({
    ...chartTheme,
    color: ['#f43f5e', '#8b5cf6', '#0ea5e9'],
    series: [
        { name: 'Load 1m', type: 'line', smooth: true, showSymbol: false },
        { name: 'Load 5m', type: 'line', smooth: true, showSymbol: false },
        { name: 'Load 15m', type: 'line', smooth: true, showSymbol: false }
    ]
});

// Handle Window Resize
window.addEventListener('resize', () => {
    cpuChart.resize();
    memChart.resize();
    netChart.resize();
    loadChart.resize();
});

// Fetch and Update Data
async function fetchMetrics() {
    try {
        const res = await fetch('/api/metrics');
        const data = await res.json();
        
        if (data.length === 0) return;

        // Update Header
        const latest = data[data.length - 1];
        document.getElementById('last-update').innerText = `Live Data: ${new Date(latest.timestamp).toLocaleTimeString()}`;
        document.getElementById('health-score').innerText = latest.score ? latest.score.toFixed(1) : '--';

        // Prepare Data Arrays
        const timestamps = data.map(d => new Date(d.timestamp));
        
        const cpuTotal = data.map((d, i) => [timestamps[i], d.cpu_percent]);
        const cpuUser = data.map((d, i) => [timestamps[i], d.usr_percent]);
        const cpuSys = data.map((d, i) => [timestamps[i], d.system_percent]);
        
        const memUsed = data.map((d, i) => [timestamps[i], d.mem_used_percent]);
        
        const load1 = data.map((d, i) => [timestamps[i], d.load_avg_1]);
        const load5 = data.map((d, i) => [timestamps[i], d.load_avg_3]); // typo in DB? 3 usually means 5
        const load15 = data.map((d, i) => [timestamps[i], d.load_avg_15]);

        // Update Charts
        cpuChart.setOption({ series: [{ data: cpuTotal }, { data: cpuUser }, { data: cpuSys }] });
        memChart.setOption({ series: [{ data: memUsed }] });
        loadChart.setOption({ series: [{ data: load1 }, { data: load5 }, { data: load15 }] });

    } catch (err) {
        console.error("Failed to fetch main metrics:", err);
    }
}

async function fetchNetMetrics() {
    try {
        const res = await fetch('/api/net_metrics');
        const data = await res.json();
        if (data.length === 0) return;

        const timestamps = data.map(d => new Date(d.timestamp));
        const recvRate = data.map((d, i) => [timestamps[i], d.rcv_bytes_rate]);
        const sendRate = data.map((d, i) => [timestamps[i], d.snd_bytes_rate]);

        netChart.setOption({ series: [{ data: recvRate }, { data: sendRate }] });
    } catch (err) {
        console.error("Failed to fetch net metrics:", err);
    }
}

// Initial fetch and set interval
fetchMetrics();
fetchNetMetrics();
setInterval(() => {
    fetchMetrics();
    fetchNetMetrics();
}, 10000); // 10 seconds (Worker push interval)
