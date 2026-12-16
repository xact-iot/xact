// XACT explainer: what XACT does, for someone deciding whether to use it.
//
// Screencasts of a local XACT server where the feature can be shown live
// (dashboards, tags, calculations, events, automation, scheduler, users,
// themes, buses map, manual), screenshots from the public demo for the
// rest (Singapore traffic map, SVG diagram, ISS, reports, mobile app), and
// frames from the companion projects' own videos (Traffic Studio,
// fleet tracking). Nothing is saved: edit mode and the visual-script editor
// are left without saving, and the theme change is local to the recording
// browser.
'use strict';
const fs = require('fs');
const path = require('path');

const CREDS = path.join(__dirname, '../../../build/video/.credentials');

const card = (kicker, title, body = '') => `<div class="kicker">${kicker}</div><h1>${title}</h1>${body}`;
const STYLE = `<style>
  #tut-card .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-top: 26px; max-width: 1500px; }
  #tut-card .grid.two { grid-template-columns: repeat(2, 1fr); max-width: 1300px; }
  #tut-card .grid.four { grid-template-columns: repeat(4, 1fr); }
  #tut-card .grid div { background: #1e293b; border: 1px solid #334155; border-radius: 10px; padding: 16px 18px; }
  #tut-card .grid b { display: block; font-size: 22px; color: #fbbf24; margin-bottom: 6px; }
  #tut-card .grid span { font-size: 18px; color: #cbd5e1; line-height: 1.4; }
  #tut-card .chat { margin-top: 22px; max-width: 1350px; font-size: 20px; line-height: 1.45; }
  #tut-card .chat .u { background: #334155; color: #fff; border-radius: 12px; padding: 12px 18px; margin: 0 0 12px 220px; }
  #tut-card .chat .a { background: #1e293b; border: 1px solid #334155; color: #cbd5e1; border-radius: 12px; padding: 12px 18px; margin: 0 160px 12px 0; }
  #tut-card .chat .a b { color: #fbbf24; }
  #tut-card .logo { width: 120px; height: 120px; margin-bottom: 10px; }
</style>`;
const grid = (tiles, cls = '') => `<div class="grid ${cls}">${tiles.map(([b, s]) => `<div><b>${b}</b><span>${s}</span></div>`).join('')}</div>`;
// A card with one or more screenshots.
const fig = (t, kicker, title, shots, cls = '') => t.card(STYLE + card(kicker, title,
  `<div class="figs ${cls}">${shots.map(([img, cap]) => `<figure><img src="${t.img(img)}">${cap ? `<figcaption>${cap}</figcaption>` : ''}</figure>`).join('')}</div>`), 'fig');

const side = label => `nav button.menu-item:has-text("${label}")`;
const open = async (t, label) => {
  const item = t.$(side(label));
  if (!(await item.isVisible())) await t.click(t.$('button.category-toggle:has-text("Settings")'), { ms: 600 });
  await t.click(item, { ms: 700 });
  await t.wait(1800);
};
const userMenu = async (t, action) => {
  await t.click(t.$('app-header button:has-text("admin")'), { ms: 700 });
  await t.wait(400);
  await t.click(t.$(`[data-action=${action}]`), { ms: 500 });
  await t.wait(800);
};
const dashMenu = async (t, action) => {
  await t.click(t.$('button[aria-label="Dashboard menu"], button[title="Dashboard menu"]'), { ms: 600 });
  await t.wait(400);
  await t.click(t.$(`[data-action=${action}]`), { ms: 500 });
  await t.wait(1200);
};
const center = () => ({ x: 900, y: 450 });

module.exports = {
  id: '00-explainer',
  title: 'What XACT can do for you',
  brand: 'XACT · Industrial IoT, simplified',
  url: 'http://127.0.0.1:8080/xact/',

  async setup(t) {
    if (!fs.existsSync(CREDS)) throw new Error(`Put XACT_VIDEO_USER and XACT_VIDEO_PASSWORD in ${CREDS}.`);
    t.creds = Object.fromEntries(fs.readFileSync(CREDS, 'utf8').trim().split('\n').map(l => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
    await t.$('#username').waitFor({ timeout: 30000 });
    const logo = fs.readFileSync(path.join(__dirname, '../../../ui/public/logo.svg')).toString('base64');
    await t.card(STYLE + `<img class="logo" src="data:image/svg+xml;base64,${logo}">` + card('Feature overview', 'XACT', '<p>An industrial IoT platform for real-time monitoring, data acquisition and process automation.</p>'));
  },

  steps: [
    // What it is.
    { id: 'intro', say: 'XACT is an industrial IoT platform for real-time monitoring, data acquisition and automation. It collects live data from your devices, shows it on dashboards and maps, raises alarms when something goes wrong, and can act on it automatically. In the next few minutes, we take a tour of what it can do, and of two applications built on top of it.' },
    { id: 'scale', say: 'XACT grows with you. It handles everything from a hobby project or a lab bench, to installations with hundreds or even thousands of devices. And you only use the parts your project needs.',
      async do(t) {
        await t.card(STYLE + card('Who it is for', 'From one sensor to thousands', grid([
          ['Monitor', 'Live values, dashboards, maps and diagrams'], ['Alert', 'Alarms, events, email, Telegram and push'], ['Automate', 'Visual scripts, calculations and schedules'],
          ['Report', 'PDF reports, on demand or scheduled'], ['Operate', 'Control widgets and the mobile app'], ['Extend', 'Plugins, APIs, AI assistants and applications']])));
      } },
    { id: 'install', say: 'Getting started is simple. There is no installer: unpack the release archive, and run the start script. On Linux, Mac or Windows, a single program serves everything. For production, a Docker Compose package adds a PostgreSQL database with TimescaleDB, and a Caddy web server with automatic HTTPS.',
      async do(t) {
        await t.card(STYLE + card('Installation', 'Unpack, start, sign in', `<pre><span class="c"># Linux or Mac</span>
tar -xzf xact-linux-amd64-<span class="p">&lt;version&gt;</span>.tar.gz
./start.sh
<span class="c"># then open</span> <span class="s">http://localhost:8080/xact/</span>

<span class="c"># Production: XACT, PostgreSQL + TimescaleDB and Caddy</span>
docker compose up -d</pre>` + grid([['Small', 'Evaluation, lab or demo: tens of devices, one executable'], ['Medium', 'Production: hundreds to thousands of devices, PostgreSQL with TimescaleDB']], 'two')));
      } },

    // The interface.
    { id: 'login', say: 'Open XACT in a browser and sign in. On a fresh install, the first screen asks you to choose the administrator\'s password.',
      async do(t) {
        await t.hideCard();
        await t.type(t.$('#username'), t.creds.XACT_VIDEO_USER);
        await t.type(t.$('#password'), t.creds.XACT_VIDEO_PASSWORD, { delay: 90 });
        await t.click(t.$('#submit-btn'), { ms: 500 });
        await t.$(side('System Metrics')).waitFor({ timeout: 30000 });
        await t.wait(1500);
      } },
    { id: 'layout', say: 'The screen has three parts. On the left are your dashboards, grouped into categories. Along the top are the open tabs, the clock and your user menu. And the main area shows the selected dashboard.',
      async do(t) {
        await t.highlight(t.$('nav'), 'Dashboards', { soft: true, pad: 0 });
        await t.wait(2600);
        await t.clearHighlights();
        await t.highlight(t.$('app-header'), 'Tabs, clock and user menu', { soft: true, pad: 0 });
        await t.wait(2600);
        await t.clearHighlights();
      } },
    { id: 'metrics', say: 'Dashboards are built from widgets. Here, XACT is monitoring itself: big numbers for the current load, and time series charts for CPU and memory, which update live as new data arrives, and can look back over days or months of history.',
      async do(t) {
        await open(t, 'System Metrics');
        await t.highlight(t.$('big-number-widget').locator('xpath=ancestor::*[contains(@class,"widget")][1]'), 'Big numbers').catch(() => {});
        await t.wait(2500);
        await t.clearHighlights();
        await t.highlight(t.$('timeseries-chart-widget'), 'Live and historical trends').catch(() => {});
        await t.wait(3000);
        await t.clearHighlights();
      } },
    { id: 'editor', say: 'To change a dashboard, switch it to edit mode. Widgets are picked from a catalogue, pointed at your data, and dragged and sized on a grid, with no programming needed.',
      async do(t) {
        await dashMenu(t, 'toggle-edit');
        const a = await t.$('button:text-is("General")').boundingBox(), b = await t.$('button:text-is("Custom")').boundingBox();
        await t.highlight({ x: a.x, y: a.y, width: b.x + b.width - a.x, height: a.height }, 'Widget catalogue by category');
        await t.wait(3500);
        await t.clearHighlights();
      } },
    { id: 'widgets', say: 'The library includes time series charts, gauges, big numbers, sparklines, status tables, event viewers, maps, HTML and SVG diagrams, and control widgets, which let operators change setpoints or send commands, with permission checks and an audit trail.',
      async do(t) {
        await dashMenu(t, 'toggle-edit');
        await t.card(STYLE + card('Dashboards and widgets', 'A widget for every job', grid([
          ['Charts', 'Time series, sparklines, previous-period comparisons'], ['Values', 'Big numbers, gauges, status tables and lines'], ['Maps', 'Assets with live icons, routes and layers'],
          ['Diagrams', 'SVG process diagrams with live colours'], ['Events', 'Event viewer and notification widgets'], ['Control', 'Setpoints and commands with permissions and audit']])));
      } },
    { id: 'iss', say: 'Here is a dashboard from the public demo, following live telemetry from the International Space Station: life support, cabin pressure and the orbit, shown in gauges, tables and trends.',
      async do(t) { await fig(t, 'Live demo', 'International Space Station telemetry', [['4-iss-detail.jpg']]); } },

    // Maps and diagrams.
    { id: 'maps', say: 'The area map places your assets on a geographic map, with their live status shown by icon, colour and animation. On the demo site, it shows Singapore\'s freeway message signs with their current text, and traffic cameras, with the latest image a click away.',
      async do(t) { await fig(t, 'Overview map', 'Your assets, where they are', [['1-vms.jpg', 'Freeway message signs'], ['2-cameras.jpg', 'Traffic cameras']]); } },
    { id: 'incidents', say: 'Dashboards can combine a map with summaries. This one counts live traffic incidents by type, and shows each one where it happened.',
      async do(t) { await fig(t, 'Overview map', 'Live incidents, summarised', [['3-incidents.jpg']]); } },
    { id: 'svg', say: 'For plants and utilities, the built-in editor draws simple SCADA-style diagrams. Pipes, pumps and tanks change colour from real-time values, and ordinary widgets can sit right on the diagram. This one is a simulated town water network.',
      async do(t) { await fig(t, 'SVG diagrams', 'Process diagrams with live data', [['5-svg.jpg']]); } },

    // Data.
    { id: 'ingest', say: 'Getting data in is easy. Devices can push readings to the REST API, publish to the built-in MQTT broker, or use NATS for high throughput and low latency. New devices and tags are created automatically from the first data they send, each organisation has its own ingest keys, and a small Python example in the repository gets a first device reporting in minutes.',
      async do(t) {
        await t.card(STYLE + card('Data ingest', 'Connect any device', grid([['REST API', 'Push readings from anything that speaks HTTP'], ['MQTT', 'Built-in broker for device telemetry'], ['NATS', 'Native, high-throughput, low-latency ingest']]) + `<pre><span class="c"># one reading, over the REST API (see demo/python-example)</span>
POST /xact/api/v1/ingest/<span class="p">{organisation}</span>/<span class="p">{device type}</span>/<span class="p">{device}</span>
{ <span class="s">"sensors"</span>: { <span class="s">"temperature_c"</span>: <span class="p">21.4</span>, <span class="s">"humidity_pct"</span>: <span class="p">48.9</span> } }</pre>`));
      } },
    { id: 'tags', say: 'All data lives in a real-time hierarchical database. Its tree mirrors your physical assets: sites, devices and their tags. The tags manager shows each tag\'s current value, its status, and when it last changed.',
      async do(t) {
        await t.hideCard();
        await open(t, 'Tags Manager');
        for (const node of ['default.WaterWorks', 'default.WaterWorks.DAM', 'default.WaterWorks.DAM.LOWER_DAM', 'default.WaterWorks.DAM.LOWER_DAM.sensors']) {
          await t.click(t.$(`.tv-node-row[data-node-path="${node}"]`)); await t.wait(900);
        }
        const leaf = t.$('.tv-leaf-row');
        if (await leaf.waitFor({ timeout: 5000 }).then(() => true, () => false)) {
          await t.moveTo({ x: 800, y: 500 }, 400);
          for (let i = 0; i < 4; i++) { await t.page.mouse.wheel(0, 120); await t.wait(250); }
          await t.wait(400);
          const rows = await t.page.locator('.tv-leaf-row').evaluateAll(els => { const a = els[0].getBoundingClientRect(), b = els[Math.min(els.length, 5) - 1].getBoundingClientRect(); return { x: a.x, y: a.y, width: a.width, height: b.bottom - a.y }; });
          await t.highlight(rows, 'Value, status, last change', { soft: true }); await t.wait(3500); await t.clearHighlights();
        } else console.error('  no tag rows to highlight');
      } },
    { id: 'templates', say: 'Templates define a type of device once, with its tags, limits and processing, and apply it to every device of that type. Each value passes through a processing pipeline, with limit checks for alarms, smoothing and custom transformations, before it is stored.',
      async do(t) { await fig(t, 'Templates and pipelines', 'Configure once, reuse everywhere', [['7-tags-manager.jpg', 'The tag tree'], ['8-tag-config.jpg', 'A tag\'s limits and processing']]); } },
    { id: 'calcs', say: 'Tag calculations derive new values from existing ones. A single expression can count, average or rank tags across the whole tree, like this one, which finds the five air quality sensors with the worst readings.',
      async do(t) {
        await t.hideCard();
        await open(t, 'Tag Calcs');
        await t.highlight(t.$('td:has-text("listHighest")'), 'One expression over many sensors').catch(() => {});
        await t.wait(3500);
        await t.clearHighlights();
      } },

    // Events and automation.
    { id: 'events', say: 'When something needs attention, XACT raises an event. Alarms can come from thresholds, state changes or more complex conditions. The events viewer lists them, filtered by severity and time, and exports them to a spreadsheet.',
      async do(t) { await open(t, 'Events List'); await t.highlight(t.$('events-viewer-widget'), '', { soft: true }).catch(() => {}); await t.wait(2500); await t.clearHighlights(); } },
    { id: 'notify', say: 'Notification profiles decide who hears about what. Events can be delivered by email, by Telegram, or as push notifications to the XACT mobile app.',
      // Stays on Profiles: the Channels tab shows real bot tokens and mail settings.
      async do(t) { await open(t, 'Notifications'); await t.highlight(t.$('notifications-widget'), 'Who hears about what', { soft: true }).catch(() => {}); await t.wait(3000); await t.clearHighlights(); } },
    { id: 'automation', say: 'For automation, XACT has visual scripts. Connect triggers, conditions, transforms and actions in a graph, to respond to tag changes, timers or manual runs, without writing code. Simulation and debug nodes let you test a workflow before it changes tags, sends commands or notifies anyone.',
      async do(t) {
        await open(t, 'Testing');
        await t.wait(1500);
        await t.highlight(t.$('visual-script-widget'), 'Trigger → condition → action', { soft: true }).catch(() => {});
        await t.wait(4000);
        await t.clearHighlights();
        await fig(t, 'Automation', 'Workflows without code', [['automation.jpg', 'The node palette: actions, conditions and transforms']]);
      } },
    { id: 'reports', say: 'PDF reports turn data into documents. A template combines live values, history and charts, and reports can be produced on demand or on a schedule, and emailed to a distribution list.',
      async do(t) { await fig(t, 'PDF reports', 'From data to documents', [['AQI-report.jpg']]); } },
    { id: 'scheduler', say: 'The scheduler runs routine jobs on a cron schedule: reports, database backups, maintenance and, where allowed, shell commands.',
      async do(t) { await t.hideCard(); await open(t, 'Scheduler'); await t.wait(2500); } },

    // Organisations, users, look and feel.
    { id: 'tenants', say: 'XACT is multi-tenant. Each organisation\'s data and configuration is fully isolated, while sharing one installation. Users can belong to several organisations, with a role in each, and permissions decide exactly what each role may see and do.',
      async do(t) {
        await open(t, 'Orgs, Users, Per');
        await t.wait(1500);
        await t.click(t.$('.tw-tab[data-tab-id=tab-users]'));
        await t.wait(2500);
        await t.click(t.$('.tw-tab[data-tab-id=tab-perms]'));
        await t.wait(2500);
      } },
    { id: 'themes', say: 'The interface can be styled to suit. Choose a light or dark theme, a widget style, or add your own theme as a plugin, to match your brand.',
      async do(t) {
        await open(t, 'System Metrics');
        await userMenu(t, 'preferences');
        await t.click(t.$('.theme-option:has-text("Sandstone")'));
        await t.wait(1800);
        await t.click(t.$('.theme-option:has-text("Lilac")'));
        await t.wait(1800);
        await t.click(t.$('.theme-option:has-text("Dark Navy")'));
        await t.wait(800);
        await t.click(t.$('#pref-close'), { ms: 500 });
      } },
    { id: 'mobile', say: 'Away from the control room, the XACT mobile app for Android gives operators their devices and live KPIs, recent events, dashboards and PDF reports, with push notifications. It is self-hosted: the app is downloaded from your own XACT server, with no app store needed.',
      async do(t) { await fig(t, 'XACT Mobile', 'Your plant in your pocket', [['mobile1.jpg'], ['mobile2.jpg'], ['mobile3.jpg'], ['mobile4.jpg']], 'phones'); } },
    { id: 'mcp', say: 'XACT also includes an MCP server, so you can work with your favourite AI assistant. Ask it to set up tags and calculations, check what is happening on site, or build a custom report, and it works within your permissions.',
      async do(t) {
        await t.card(STYLE + card('AI assistants · illustrative conversation', 'Built-in MCP server', `<div class="chat">
          <div class="u">Which pumps at the west booster station ran above their pressure limit this week?</div>
          <div class="a">Pump <b>B2</b> exceeded <b>720 kPa</b> three times, the longest for 14 minutes on Tuesday. Pump B1 stayed within limits.</div>
          <div class="u">Add a tag calculation for the station's total flow, and a weekly PDF report.</div>
          <div class="a">Done: <b>WestBooster.TotalFlow</b> sums both pumps every 60 seconds, and the report is scheduled for Mondays at 07:00.</div></div>`));
      } },
    { id: 'plugins', say: 'And when you need more, plugins add custom widgets, map layers, themes, sign-in providers and processing blocks. Whole applications can be built on XACT, using its database, dashboards and maps.',
      async do(t) {
        await t.card(STYLE + card('Extensibility', 'Plugins and applications', grid([['Widgets', 'Custom dashboard widgets'], ['Map layers', 'New item types on the area map'], ['Themes', 'Your colours and fonts'],
          ['Authentication', 'Your own sign-in provider'], ['Processing', 'Pipeline and visual-script blocks'], ['Applications', 'Complete products built on XACT']])));
      } },

    // Companion projects.
    { id: 'companions', say: 'Two such applications are available as companion projects.',
      async do(t) { await t.card(STYLE + card('Built on XACT', 'Companion projects', grid([['Traffic Studio', 'Traffic signal modelling and simulation'], ['Fleet tracking', 'Public bus information, and more to come']], 'two'))); } },
    { id: 'traffic', say: 'Traffic Studio is a traffic engineering application. It imports a road network from OpenStreetMap, simulates every vehicle, lane and signal with the SUMO simulator, and runs the signals under a virtual controller that behaves like a real one. Engineers use it to test timing plans and adaptive strategies, and to compare the results with evidence. It runs as a widget inside XACT, and has its own series of videos.',
      async do(t) {
        await fig(t, 'Companion project', 'Traffic Studio', [['ts-75.jpg', 'Networks built from OpenStreetMap'], ['ts-200.jpg', 'Live simulation under a virtual controller']]);
        await t.wait(9000);
        await fig(t, 'Companion project', 'Traffic Studio', [['ts-150.jpg', 'Real signal logic: groups, stages, intergreens'], ['ts-260.jpg', 'Strategies compared with evidence']]);
      } },
    { id: 'fleet', say: 'Fleet tracking is a family of applications for vehicles. The first is a low-cost public bus information system. Drivers\' Android phones report each bus\'s position, operators follow the service on an XACT map, like these routes, and passengers see live arrival times on a public web page. It too has its own explainer video.',
      async do(t) {
        await fig(t, 'Companion project', 'Fleet tracking: public bus information', [['bus-1.jpg', 'Phones as trackers'], ['bus-5.jpg', 'Arrival times for passengers']]);
        await t.wait(7000);
        await t.hideCard();
        await open(t, 'Buses');
        await t.wait(1500);
        await t.highlight(t.$('area-map-widget'), 'Bus routes and stops on the XACT area map', { soft: true }).catch(() => {});
        await t.wait(3000);
        await t.clearHighlights();
      } },
    { id: 'help', say: 'Help is always close at hand. The online manual is built in, from getting started to preparing for production.',
      async do(t) {
        await open(t, 'Help');
        await t.moveTo({ x: 1000, y: 500 }, 500);
        for (let i = 0; i < 6; i++) { await t.page.mouse.wheel(0, 260); await t.wait(450); }
      } },
    { id: 'outro', say: 'That is XACT: real-time data, dashboards and maps, alarms, automation and reports, on the web and on your phone, in a package that installs in minutes. Download a release, unpack it, run the start script, and send your first data. Thanks for watching.', hold: 2500,
      async do(t) {
        await t.wait(1500);
        const logo = fs.readFileSync(path.join(__dirname, '../../../ui/public/logo.svg')).toString('base64');
        await t.card(STYLE + `<img class="logo" src="data:image/svg+xml;base64,${logo}">` + card('Industrial IoT, simplified', 'Get started with XACT', '<ul><li>Download a release, unpack it and run the start script</li><li>Open <b>/xact/</b> and set the administrator password</li><li>Send your first data with the REST, MQTT or NATS examples</li><li>See also: Traffic Studio and fleet tracking videos</li></ul>'));
      } },
  ],
};
