const htmlContent = `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Gemini 额度观测台</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
        body { font-family: 'Inter', 'SF Pro Display', '-apple-system', sans-serif; }
    </style>
</head>
<body class="bg-slate-900 text-slate-100 min-h-screen antialiased flex flex-col">

    <header class="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-50">
        <div class="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
            <div class="flex items-center space-x-3">
                <div class="w-3 h-3 rounded-full bg-indigo-500 animate-pulse"></div>
                <span class="text-lg font-bold tracking-wider bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-cyan-400">GEMINI QUOTA OBSERVER</span>
            </div>
            <div class="text-xs text-slate-400 bg-slate-800 px-3 py-1.5 rounded-full border border-slate-700" id="live-clock">---</div>
        </div>
    </header>

    <main class="flex-grow max-w-6xl w-full mx-auto px-4 py-8 space-y-6">

        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div class="bg-slate-800/50 border border-slate-700/60 rounded-2xl p-6 flex flex-col justify-between">
                <div>
                    <h3 class="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">极速登记额度</h3>
                    <div class="relative rounded-xl shadow-sm">
                        <input type="number" id="quota-input" min="0" max="100" step="1" placeholder="0 - 100"
                            class="w-full bg-slate-950 border border-slate-700 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl py-4 pl-5 pr-12 text-2xl font-bold text-slate-100 placeholder-slate-600 focus:outline-none transition-all">
                        <div class="absolute inset-y-0 right-0 pr-5 flex items-center pointer-events-none">
                            <span class="text-xl font-semibold text-slate-500">%</span>
                        </div>
                    </div>
                    <p class="text-xs text-slate-500 mt-2">请输入当前已消耗的额度百分比（如：已用 60% 则输入 60）</p>
                </div>
                <button id="submit-btn" class="mt-6 w-full bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-medium py-3.5 px-4 rounded-xl shadow-lg shadow-indigo-950/50 transition-all active:scale-[0.98]">
                    确认存入当前快照
                </button>
            </div>

            <div class="lg:col-span-2 grid grid-cols-2 gap-4">
                <div class="bg-slate-800/40 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
                    <span class="text-xs font-medium text-slate-400">当前已消耗状态</span>
                    <div class="my-2 flex items-baseline">
                        <span class="text-4xl font-extrabold text-slate-100 tracking-tight" id="metric-latest">--</span>
                        <span class="text-sm font-semibold text-slate-400 ml-1">%</span>
                    </div>
                    <div class="w-full bg-slate-950 rounded-full h-1.5 overflow-hidden">
                        <div id="metric-progress-bar" class="bg-indigo-500 h-1.5 transition-all duration-500" style="width: 0%"></div>
                    </div>
                </div>

                <div class="bg-slate-800/40 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
                    <span class="text-xs font-medium text-slate-400">活跃段时内每分钟速率</span>
                    <div class="my-2 flex items-baseline">
                        <span class="text-4xl font-extrabold text-emerald-400 tracking-tight" id="metric-rate-min">--</span>
                        <span class="text-xs font-semibold text-slate-400 ml-1">%/min</span>
                    </div>
                    <span class="text-xs text-slate-500" id="metric-rate-hour">等效: -- %/hr</span>
                </div>

                <div class="bg-slate-800/40 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
                    <span class="text-xs font-medium text-slate-400">时段内累计净消耗额度</span>
                    <div class="my-2 flex items-baseline">
                        <span class="text-4xl font-extrabold text-indigo-400 tracking-tight" id="metric-total-consumed">--</span>
                        <span class="text-sm font-semibold text-slate-400 ml-1">%</span>
                    </div>
                    <span class="text-xs text-slate-500">已扣除自动刷新冲抵部分</span>
                </div>

                <div class="bg-slate-800/40 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
                    <span class="text-xs font-medium text-slate-400">观测到自动刷新次数</span>
                    <div class="my-2 flex items-baseline">
                        <span class="text-4xl font-extrabold text-cyan-400 tracking-tight" id="metric-resets">--</span>
                        <span class="text-sm font-semibold text-slate-400 ml-1">次</span>
                    </div>
                    <span class="text-xs text-slate-500">数据自 100%->0% 循环跨越</span>
                </div>
            </div>
        </div>

        <div class="bg-slate-800/30 border border-slate-800 rounded-2xl p-6 space-y-6">
            <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h3 class="text-base font-bold text-slate-200">额度变化波动图谱</h3>
                    <p class="text-xs text-slate-400">动态监控并对齐跨周期刷新锯齿波</p>
                </div>
                <div class="flex flex-wrap gap-2 bg-slate-950 p-1 rounded-xl border border-slate-800 self-start sm:self-center">
                    <button data-range="1h" class="range-btn px-3 py-1.5 text-xs font-medium rounded-lg text-slate-400 hover:text-slate-200 transition-all">1小时</button>
                    <button data-range="3h" class="range-btn px-3 py-1.5 text-xs font-medium rounded-lg text-slate-400 hover:text-slate-200 transition-all">3小时</button>
                    <button data-range="6h" class="range-btn px-3 py-1.5 text-xs font-medium rounded-lg text-slate-400 hover:text-slate-200 transition-all">6小时</button>
                    <button data-range="24h" class="range-btn px-3 py-1.5 text-xs font-medium rounded-lg text-slate-400 hover:text-slate-200 transition-all">24小时</button>
                    <button data-range="7d" class="range-btn px-3 py-1.5 text-xs font-medium rounded-lg text-slate-400 hover:text-slate-200 transition-all">本周</button>
                    <button data-range="all" class="range-btn px-3 py-1.5 text-xs font-medium rounded-lg text-slate-400 hover:text-slate-200 transition-all">全部</button>
                </div>
            </div>

            <div class="w-full bg-slate-950/40 border border-slate-900 rounded-xl p-2 relative h-[340px]">
                <canvas id="quotaChart"></canvas>
            </div>
        </div>

        <div class="bg-slate-800/30 border border-slate-800 rounded-2xl overflow-hidden">
            <div class="px-6 py-4 border-b border-slate-800">
                <h3 class="text-sm font-bold text-slate-300">历史事件日志</h3>
            </div>
            <div class="overflow-x-auto">
                <table class="w-full text-left border-collapse">
                    <thead>
                        <tr class="bg-slate-900/60 text-xs font-semibold text-slate-400 uppercase border-b border-slate-800">
                            <th class="px-6 py-3.5">记录时间</th>
                            <th class="px-6 py-3.5">已消耗量</th>
                            <th class="px-6 py-3.5 text-right">管理操作</th>
                        </tr>
                    </thead>
                    <tbody id="logs-tbody" class="divide-y divide-slate-800/60 text-sm text-slate-300">
                    </tbody>
                </table>
            </div>
        </div>
    </main>

    <footer class="border-t border-slate-800 py-6 text-center text-xs text-slate-600">
        轻量化高隔离能耗监控中心 &copy; 2026
    </footer>

    <script>
        let currentRange = '24h';
        let chartInstance = null;

        setInterval(() => {
            document.getElementById('live-clock').innerText = new Date().toLocaleString('zh-CN', { hour12: false });
        }, 1000);

        document.addEventListener('DOMContentLoaded', () => {
            initApp();
        });

        function initApp() {
            document.querySelectorAll('.range-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    currentRange = e.target.getAttribute('data-range');
                    updateRangeButtonUI();
                    fetchAndRender();
                });
            });

            document.getElementById('submit-btn').addEventListener('click', submitLog);

            document.getElementById('quota-input').addEventListener('keydown', (e) => {
                if(e.key === 'Enter') submitLog();
            });

            updateRangeButtonUI();
            fetchAndRender();
        }

        function updateRangeButtonUI() {
            document.querySelectorAll('.range-btn').forEach(btn => {
                if(btn.getAttribute('data-range') === currentRange) {
                    btn.className = "range-btn px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 text-white shadow shadow-indigo-950/50 transition-all";
                } else {
                    btn.className = "range-btn px-3 py-1.5 text-xs font-medium rounded-lg text-slate-400 hover:text-slate-200 transition-all";
                }
            });
        }

        async function fetchAndRender() {
            try {
                const res = await fetch(\`/api/logs?range=\${currentRange}\`);
                const logs = await res.json();

                renderMetrics(logs);
                renderChart(logs);
                renderTable([...logs].reverse());
            } catch (err) {
                console.error("加载核心数据失败:", err);
            }
        }

        async function submitLog() {
            const input = document.getElementById('quota-input');
            const val = parseFloat(input.value);
            if (isNaN(val) || val < 0 || val > 100) {
                alert("请输入 0 到 100 之间的合法整数百分比。");
                return;
            }

            try {
                const res = await fetch('/api/logs', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ percentage: val })
                });
                if (res.ok) {
                    input.value = '';
                    await fetchAndRender();
                } else {
                    alert("服务器存入失败");
                }
            } catch (err) {
                console.error("提交异常:", err);
            }
        }

        async function deleteLog(id) {
            if(!confirm("确定要移除这一条快照数据吗？")) return;
            try {
                const res = await fetch(\`/api/logs/\${id}\`, { method: 'DELETE' });
                if(res.ok) {
                    await fetchAndRender();
                }
            } catch(err) {
                console.error("删除失败:", err);
            }
        }

        function renderMetrics(logs) {
            if(logs.length === 0) {
                document.getElementById('metric-latest').innerText = '--';
                document.getElementById('metric-progress-bar').style.width = '0%';
                document.getElementById('metric-rate-min').innerText = '--';
                document.getElementById('metric-rate-hour').innerText = '等效: -- %/hr';
                document.getElementById('metric-total-consumed').innerText = '--';
                document.getElementById('metric-resets').innerText = '--';
                return;
            }

            const latest = logs[logs.length - 1].percentage;
            document.getElementById('metric-latest').innerText = latest;
            document.getElementById('metric-progress-bar').style.width = \`\${latest}%\`;

            let totalConsumed = 0;
            let resets = 0;
            let totalActiveTimeMs = 0;

            for(let i = 1; i < logs.length; i++) {
                const prev = logs[i-1];
                const curr = logs[i];
                const deltaT = curr.timestamp - prev.timestamp;

                if (curr.percentage >= prev.percentage) {
                    totalConsumed += (curr.percentage - prev.percentage);
                    if(deltaT > 0) totalActiveTimeMs += deltaT;
                } else {
                    resets++;
                    totalConsumed += curr.percentage;
                    if(deltaT > 0) totalActiveTimeMs += deltaT;
                }
            }

            document.getElementById('metric-total-consumed').innerText = totalConsumed.toFixed(1);
            document.getElementById('metric-resets').innerText = resets;

            if (totalActiveTimeMs > 0 && logs.length > 1) {
                const ratePerMin = totalConsumed / (totalActiveTimeMs / 60000);
                const ratePerHour = totalConsumed / (totalActiveTimeMs / 3600000);

                document.getElementById('metric-rate-min').innerText = ratePerMin.toFixed(3);
                document.getElementById('metric-rate-hour').innerText = \`等效: \${ratePerHour.toFixed(1)} %/hr\`;
            } else {
                document.getElementById('metric-rate-min').innerText = '--';
                document.getElementById('metric-rate-hour').innerText = '等效: -- %/hr';
            }
        }

        function renderChart(logs) {
            const ctx = document.getElementById('quotaChart').getContext('2d');

            if(chartInstance) {
                chartInstance.destroy();
            }

            const chartData = logs.map(l => ({
                x: l.timestamp,
                y: l.percentage
            }));

            const now = Date.now();
            let minX = now - 24 * 60 * 60 * 1000;
            let maxX = now;

            if (currentRange === '1h') minX = now - 60 * 60 * 1000;
            else if (currentRange === '3h') minX = now - 3 * 60 * 60 * 1000;
            else if (currentRange === '6h') minX = now - 6 * 60 * 60 * 1000;
            else if (currentRange === '7d') minX = now - 7 * 24 * 60 * 60 * 1000;
            else if (currentRange === 'all') {
                if (logs.length > 0) {
                    minX = logs[0].timestamp;
                    maxX = logs[logs.length - 1].timestamp;
                    if (maxX - minX < 60000) { minX -= 60000; maxX += 60000; }
                }
            }

            chartInstance = new Chart(ctx, {
                type: 'line',
                data: {
                    datasets: [{
                        label: '已消耗额度 (%)',
                        data: chartData,
                        borderColor: '#6366f1',
                        borderWidth: 2.5,
                        backgroundColor: 'rgba(99, 102, 241, 0.06)',
                        fill: true,
                        tension: 0.15,
                        pointBackgroundColor: '#818cf8',
                        pointBorderColor: '#0f172a',
                        pointBorderWidth: 1.5,
                        pointRadius: 4,
                        pointHoverRadius: 6
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false }
                    },
                    scales: {
                        y: {
                            min: 0,
                            max: 100,
                            grid: { color: 'rgba(51, 65, 85, 0.2)' },
                            ticks: { color: '#94a3b8', font: { size: 10 } }
                        },
                        x: {
                            type: 'linear',
                            min: minX,
                            max: maxX,
                            grid: { color: 'rgba(51, 65, 85, 0.1)' },
                            ticks: {
                                color: '#94a3b8',
                                font: { size: 10 },
                                maxRotation: 45,
                                callback: function(value) {
                                    const d = new Date(value);
                                    return \`\${String(d.getHours()).padStart(2, '0')}:\${String(d.getMinutes()).padStart(2, '0')}\`;
                                }
                            }
                        }
                    }
                }
            });
        }

        function renderTable(reversedLogs) {
            const tbody = document.getElementById('logs-tbody');
            if(reversedLogs.length === 0) {
                tbody.innerHTML = \`<tr><td colspan="3" class="px-6 py-8 text-center text-slate-500">尚无任何快照快存记录</td></tr>\`;
                return;
            }

            tbody.innerHTML = reversedLogs.map(l => {
                const timeStr = new Date(l.timestamp).toLocaleString('zh-CN', { hour12: false });
                return \`
                    <tr class="hover:bg-slate-800/20 transition-all">
                        <td class="px-6 py-3.5 font-mono text-xs text-slate-400">\${timeStr}</td>
                        <td class="px-6 py-3.5 font-semibold text-slate-200">\${l.percentage} %</td>
                        <td class="px-6 py-3.5 text-right">
                            <button onclick="deleteLog(\${l.id})" class="text-xs font-medium text-rose-400 hover:text-rose-300 bg-rose-950/40 hover:bg-rose-900/40 border border-rose-900/50 px-2.5 py-1 rounded-md transition-all">
                                擦除
                            </button>
                        </td>
                    </tr>
                \`;
            }).join('');
        }
    </script>
</body>
</html>
`;

export default {
    async fetch(request, env) {
        const url = new URL(request.url);

        if (url.pathname === "/api/logs" && request.method === "GET") {
            const range = url.searchParams.get("range") || "24h";
            let timeLimit = 0;
            const now = Date.now();

            if (range === "1h") timeLimit = now - 60 * 60 * 1000;
            else if (range === "3h") timeLimit = now - 3 * 60 * 60 * 1000;
            else if (range === "6h") timeLimit = now - 6 * 60 * 60 * 1000;
            else if (range === "24h") timeLimit = now - 24 * 60 * 60 * 1000;
            else if (range === "7d") timeLimit = now - 7 * 24 * 60 * 60 * 1000;
            else timeLimit = 0;

            try {
                let query = "SELECT * FROM quota_logs WHERE timestamp >= ? ORDER BY timestamp ASC";
                let params = [timeLimit];
                if (range === "all") {
                    query = "SELECT * FROM quota_logs ORDER BY timestamp ASC";
                    params = [];
                }
                const { results } = await env.DB.prepare(query).bind(...params).all();
                return new Response(JSON.stringify(results), {
                    headers: { "Content-Type": "application/json" }
                });
            } catch (err) {
                return new Response(JSON.stringify({ error: err.message }), { status: 500 });
            }
        }

        if (url.pathname === "/api/logs" && request.method === "POST") {
            try {
                const { percentage } = await request.json();
                const numVal = parseFloat(percentage);
                if (isNaN(numVal) || numVal < 0 || numVal > 100) {
                    return new Response("Bad Request", { status: 400 });
                }
                const currentTimestamp = Date.now();
                await env.DB.prepare("INSERT INTO quota_logs (percentage, timestamp) VALUES (?, ?)")
                    .bind(numVal, currentTimestamp)
                    .run();
                return new Response("Created", { status: 201 });
            } catch (err) {
                return new Response(err.message, { status: 500 });
            }
        }

        if (url.pathname.startsWith("/api/logs/") && request.method === "DELETE") {
            const id = url.pathname.split("/")[3];
            try {
                await env.DB.prepare("DELETE FROM quota_logs WHERE id = ?").bind(id).run();
                return new Response("Deleted", { status: 250 });
            } catch (err) {
                return new Response(err.message, { status: 500 });
            }
        }

        if (url.pathname === "/" && request.method === "GET") {
            return new Response(htmlContent, {
                headers: { "Content-Type": "text/html;charset=UTF-8" }
            });
        }

        return new Response("Not Found", { status: 404 });
    }
};
