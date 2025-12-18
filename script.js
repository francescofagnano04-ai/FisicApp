/* =========================================
   1. CONFIGURAZIONE E STATO
   ========================================= */
const App = { 
    problem: null, 
    isPlaying: false, 
    currentTime: 0, 
    maxTime: 10, 
    lastFrame: 0, 
    simData: null,
    ghostData: null 
};

// ORDINE CATEGORIE (Programma Liceo Completo)
const CATEGORIE_ORDINATE = [
    "Grandezze e Vettori",   
    "Cinematica",            
    "Dinamica",              
    "Lavoro ed Energia",     
    "Gravitazione",          
    "Fluidi",                
    "Termodinamica",         
    "Onde e Suono",          
    "Ottica",                
    "Elettrostatica",        
    "Circuiti Elettrici",    
    "Magnetismo",             
    "Fisica Moderna",
    "Strumenti"        
];

// Gestione Tema
const THEME = {
    current: localStorage.getItem('theme') || 'light',
    toggle: () => {
        THEME.current = THEME.current === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', THEME.current);
        localStorage.setItem('theme', THEME.current);
        if(App.simData) { renderSim(); drawAllCharts(); }
    }
};

// FATTORI DI CONVERSIONE BASE
const CONVERTERS = {
    length: { "m": 1, "km": 1000, "cm": 0.01, "mm": 0.001 },
    volume: { "m³": 1, "L": 0.001, "mL": 1e-6, "cm³": 1e-6 },
    speed:  { "m/s": 1, "km/h": 0.277778 },
    time:   { "s": 1, "min": 60, "h": 3600 },
    mass:   { "kg": 1, "g": 0.001, "t": 1000 },
    force:  { "N": 1, "kN": 1000 },
    energy: { "J": 1, "kJ": 1000, "cal": 4.184 },
    const:  { "N/m": 1 }, 
    accel:  { "m/s²": 1 },
    frequency: { "Hz": 1, "kHz": 1000, "MHz": 1e6 },
    pressure: { "Pa": 1, "kPa": 1000, "atm": 101325, "bar": 100000 },
    temperature: { "K": 1 },
    magnetic: { "T": 1, "mT": 0.001, "µT": 1e-6 },
    
    // --- NUOVE CATEGORIE ELETTRICHE SEPARATE ---
    charge:     { "C": 1, "mC": 0.001, "µC": 1e-6, "nC": 1e-9 },
    current:    { "A": 1, "mA": 0.001, "kA": 1000 },
    voltage:    { "V": 1, "mV": 0.001, "kV": 1000 },
    resistance: { "Ω": 1, "kΩ": 1000, "MΩ": 1e6 },
    power: { "W": 1, "kW": 1000, "mW": 0.001, "hp": 745.7 }
};

/* =========================================
   2. DATABASE PROBLEMI
   ========================================= */
const DATABASE = [
    // 1. MRU
    {
        id: "mru", cat: "Cinematica", titolo: "Moto Rettilineo Uniforme",
        teoria: `
            <h3>Concetto</h3>
            <p>Un corpo si muove di moto rettilineo uniforme se la sua velocità è costante in modulo, direzione e verso.</p>
            <div style="background:var(--input-bg);padding:15px;border-radius:10px;border:1px solid var(--border);margin:15px 0;">
                $$S(t) = S_0 + v \\cdot t$$
            </div>
            <ul>
                <li><strong>S₀</strong>: Posizione iniziale (m)</li>
                <li><strong>v</strong>: Velocità costante (m/s)</li>
                <li><strong>t</strong>: Tempo trascorso (s)</li>
            </ul>`,
        variabili: [
            { id: "s0", nome: "Posizione Iniz. (s₀)", type: "length", unit: "m", default: 0 },
            { id: "v", nome: "Velocità (v)", type: "speed", unit: "m/s", default: 10 },
            { id: "t", nome: "Tempo (t)", type: "time", unit: "s", default: 5 },
            { id: "s", nome: "Posizione Fin. (s)", type: "length", unit: "m", default: 50, isResult: true }
        ],
        calcola: (d, inc) => {
            let res=0, steps="", dur=d.t||5;
            const add = (t, f) => `<div class="step-item"><div class="step-title">${t}</div>${f}</div>`;
            if (inc==='s') { res=d.s0+d.v*dur; steps+=add("Legge Oraria",`$$S = ${d.s0.toFixed(2)} + ${d.v.toFixed(2)}\\cdot${dur.toFixed(2)} = \\mathbf{${res.toFixed(2)}}$$`); }
            else if (inc==='v') { if(dur===0)return{error:"Tempo 0"}; res=(d.s-d.s0)/dur; steps+=add("Formula Inversa",`$$v = \\frac{${d.s.toFixed(2)}-${d.s0.toFixed(2)}}{${dur.toFixed(2)}} = \\mathbf{${res.toFixed(2)}}$$`); }
            else if (inc==='t') { if(d.v===0)return{error:"Velocità 0"}; res=(d.s-d.s0)/d.v; dur=res; steps+=add("Formula Inversa",`$$t = \\frac{${d.s.toFixed(2)}-${d.s0.toFixed(2)}}{${d.v.toFixed(2)}} = \\mathbf{${res.toFixed(2)}}$$`); }
            return { val: res, text: steps, sim: { type:'mru', s0:d.s0, v:(inc==='v'?res:d.v), duration:dur } };
        }
    },
    // 2. MUA
    {
        id: "mua", cat: "Cinematica", titolo: "Moto Unif. Accelerato",
        teoria: `
            <h3>Concetto</h3>
            <p>Il moto è caratterizzato da un'accelerazione costante. La velocità cambia linearmente nel tempo.</p>
            <div style="background:var(--input-bg);padding:15px;border-radius:10px;border:1px solid var(--border);margin:15px 0;">
                $$S(t) = S_0 + v_0 t + \\frac{1}{2} a t^2$$
                $$v(t) = v_0 + a t$$
            </div>`,
        variabili: [
            { id: "s0", nome: "Pos. Iniziale", type: "length", unit: "m", default: 0 },
            { id: "v0", nome: "Vel. Iniziale", type: "speed", unit: "m/s", default: 0 },
            { id: "a",  nome: "Accelerazione", type: "accel", unit: "m/s²", default: 2 },
            { id: "t",  nome: "Tempo", type: "time", unit: "s", default: 5 },
            { id: "s",  nome: "Pos. Finale", type: "length", unit: "m", default: 25, isResult: true }
        ],
        calcola: (d, inc) => {
            let res=0, steps="", dur=d.t||5;
            const add = (t, f) => `<div class="step-item"><div class="step-title">${t}</div>${f}</div>`;
            if(inc==='s') { res=d.s0 + d.v0*dur + 0.5*d.a*dur*dur; steps+=add("Legge Oraria", `$$S = \\dots = \\mathbf{${res.toFixed(2)}}$$`); }
            else if(inc==='a') { if(dur===0)return{error:"Tempo 0"}; res=2*(d.s - d.s0 - d.v0*dur)/(dur*dur); steps+=add("Inversa", `$$a = \\dots = \\mathbf{${res.toFixed(2)}}$$`); }
            return { val: res, text: steps, sim: { type:'mua', s0:d.s0, v0:d.v0, a:(inc==='a'?res:d.a), duration:dur } };
        }
    },
    // 3. NEWTON
    {
        id: "newton", cat: "Dinamica", titolo: "Secondo Principio",
        teoria: `
            <h3>Secondo Principio della Dinamica</h3>
            <p>La risultante delle forze applicate a un corpo è pari al prodotto della sua massa per l'accelerazione.</p>
            <div style="background:var(--input-bg);padding:15px;border-radius:10px;border:1px solid var(--border);margin:15px 0;">
                $$F = m \\cdot a$$
            </div>`,
        variabili: [
            { id: "m", nome: "Massa", type: "mass", unit: "kg", default: 10 },
            { id: "a", nome: "Accelerazione", type: "accel", unit: "m/s²", default: 5 },
            { id: "F", nome: "Forza", type: "force", unit: "N", default: 50, isResult: true }
        ],
        calcola: (d, inc) => {
            let res=0, steps="";
            const add = (t, f) => `<div class="step-item"><div class="step-title">${t}</div>${f}</div>`;
            if(inc==='F') { res=d.m*d.a; steps+=add("Formula",`$$F = m \\cdot a = \\mathbf{${res.toFixed(2)}}$$`); }
            else if(inc==='a') { if(d.m===0)return{error:"Massa 0"}; res=d.F/d.m; steps+=add("Inversa",`$$a = F/m = \\mathbf{${res.toFixed(2)}}$$`); }
            else if(inc==='m') { if(d.a===0)return{error:"Acc 0"}; res=d.F/d.a; steps+=add("Inversa",`$$m = F/a = \\mathbf{${res.toFixed(2)}}$$`); }
            let simA = (inc==='a' ? res : d.a);
            return { val: res, text: steps, sim: { type:'newton', m:(inc==='m'?res:d.m), a:simA, duration:5 } };
        }
    },
    // 4. HOOKE
    {
        id: "hooke", cat: "Dinamica", titolo: "Legge di Hooke",
        teoria: `
            <h3>Forza Elastica</h3>
            <p>Una molla deformata esercita una forza di richiamo proporzionale allo spostamento dalla posizione di equilibrio.</p>
            <div style="background:var(--input-bg);padding:15px;border-radius:10px;border:1px solid var(--border);margin:15px 0;">
                $$F = k \\cdot x$$
            </div>`,
        variabili: [
            { id: "k", nome: "Costante K", type: "const", unit: "N/m", default: 100 },
            { id: "x", nome: "Allungamento", type: "length", unit: "m", default: 0.5 },
            { id: "F", nome: "Forza", type: "force", unit: "N", default: 50, isResult: true }
        ],
        calcola: (d, inc) => {
            let res=0, steps="";
            const add = (t, f) => `<div class="step-item"><div class="step-title">${t}</div>${f}</div>`;
            if(inc==='F'){ res=d.k*d.x; steps+=add("Calcolo",`$$F = k \\cdot x = \\mathbf{${res.toFixed(2)}}$$`); }
            else if(inc==='x'){ res=d.F/d.k; steps+=add("Inversa",`$$x = F/k = \\mathbf{${res.toFixed(2)}}$$`); }
            else if(inc==='k'){ res=d.F/d.x; steps+=add("Inversa",`$$k = F/x = \\mathbf{${res.toFixed(2)}}$$`); }
            return { val: res, text: steps, sim: { type:'hooke', k:(inc==='k'?res:d.k), x:(inc==='x'?res:d.x), F:(inc==='F'?res:d.F), duration:2 } };
        }
    },
    // 5. OHM
    {
        id: "ohm", cat: "Circuiti Elettrici", titolo: "Legge di Ohm",
        teoria: `
            <h3>Prima Legge di Ohm</h3>
            <p>Nei conduttori metallici l'intensità di corrente è direttamente proporzionale alla differenza di potenziale applicata.</p>
            <div style="background:var(--input-bg);padding:15px;border-radius:10px;border:1px solid var(--border);margin:15px 0;">
                $$V = R \\cdot I$$
            </div>`,
        variabili: [
            { id: "R", nome: "Resistenza", type: "resistance", unit: "Ω", default: 10 },
            { id: "I", nome: "Corrente", type: "current", unit: "A", default: 2 },
            { id: "V", nome: "Tensione", type: "voltage", unit: "V", default: 20, isResult: true }
        ],
        calcola: (d, inc) => {
            let res=0, steps="";
            const add = (t, f) => `<div class="step-item"><div class="step-title">${t}</div>${f}</div>`;
            if(inc==='V'){ res=d.R*d.I; steps+=add("Calcolo",`$$V = R \\cdot I = \\mathbf{${res.toFixed(2)}}$$`); }
            else if(inc==='I'){ res=d.V/d.R; steps+=add("Inversa",`$$I = V/R = \\mathbf{${res.toFixed(2)}}$$`); }
            else if(inc==='R'){ res=d.V/d.I; steps+=add("Inversa",`$$R = V/I = \\mathbf{${res.toFixed(2)}}$$`); }
            return { val: res, text: steps, sim: { type:'ohm', R:(inc==='R'?res:d.R), I:(inc==='I'?res:d.I), V:(inc==='V'?res:d.V), duration:10 } };
        }
    },
    // 6. CADUTA GRAVI (Cinematica Verticale)
    {
        id: "caduta", cat: "Cinematica", titolo: "Caduta dei Gravi (Moto Verticale)",
        teoria: `
            <h3>Concetto</h3>
            <p>È un caso particolare di Moto Uniformemente Accelerato dove l'unica forza è la gravità, quindi $a = -g$. Si assume l'asse $y$ positivo verso l'alto.</p>
            <div style="background:var(--input-bg);padding:15px;border-radius:10px;border:1px solid var(--border);margin:15px 0;">
                $$y(t) = y_0 + v_0 t - \\frac{1}{2} g t^2$$
                $$v(t) = v_0 - g t$$
                <p>Dove $g \\approx 9.81 \\text{ m/s}^2$</p>
            </div>`,
        variabili: [
            { id: "y0", nome: "Altezza Iniz. (y₀)", type: "length", unit: "m", default: 50 },
            { id: "v0", nome: "Vel. Iniziale (v₀)", type: "speed", unit: "m/s", default: 0 },
            { id: "t",  nome: "Tempo (t)", type: "time", unit: "s", default: 3.19 }, // Tempo default per y=0
            { id: "y",  nome: "Altezza Finale (y)", type: "length", unit: "m", default: 0, isResult: true }
        ],
        calcola: (d, inc) => {
            const g = 9.81;
            let res=0, steps="", dur=d.t||0;
            const add = (t, f) => `<div class="step-item"><div class="step-title">${t}</div>${f}</div>`;

            if(inc==='y') { 
                res = d.y0 + d.v0 * dur - 0.5 * g * dur * dur; 
                steps+=add("Legge Oraria ($g = 9.81$)", `$$y = ${d.y0.toFixed(2)} + ${d.v0.toFixed(2)}\\cdot${dur.toFixed(2)} - 0.5 \\cdot 9.81 \\cdot ${dur.toFixed(2)}^2 = \\mathbf{${res.toFixed(2)}}$$`); 
            } else {
                 // Per la Caduta dei Gravi, è difficile ricavare t o v0 con l'equazione quadratica, quindi focalizziamo su y
                 return {error: "Per il moto del grave si calcola solo l'Altezza Finale (y)."};
            }
            
            return { val: res, text: steps, sim: { type:'mua', s0:d.y0, v0:d.v0, a:-g, duration:dur } };
        }
    },
    // 7. ENERGIA CINETICA
    {
        id: "kinetic", cat: "Lavoro ed Energia", titolo: "Energia Cinetica",
        teoria: `
            <h3>Concetto</h3>
            <p>Energia posseduta da un corpo in virtù del suo movimento. È proporzionale alla massa e al quadrato della velocità.</p>
            <div style="background:var(--input-bg);padding:15px;border-radius:10px;border:1px solid var(--border);margin:15px 0;">
                $$E_k = \\frac{1}{2} m v^2$$
            </div>
            <p>L'unità di misura dell'energia (Joule) è la stessa del lavoro.</p>`,
        variabili: [
            { id: "m", nome: "Massa (m)", type: "mass", unit: "kg", default: 5 },
            { id: "v", nome: "Velocità (v)", type: "speed", unit: "m/s", default: 4 },
            { id: "Ek", nome: "Energia Cinetica (E_k)", type: "energy", unit: "J", default: 40, isResult: true }
        ],
        calcola: (d, inc) => {
            let res=0, steps="";
            const add = (t, f) => `<div class="step-item"><div class="step-title">${t}</div>${f}</div>`;

            if(inc==='Ek') { 
                res = 0.5 * d.m * d.v * d.v; 
                steps+=add("Formula Diretta", `$$E_k = 0.5 \\cdot ${d.m.toFixed(2)} \\cdot ${d.v.toFixed(2)}^2 = \\mathbf{${res.toFixed(2)}}$$`); 
            } 
            else if(inc==='m') { 
                if(d.v===0) return {error:"Velocità zero. Massa non calcolabile."}; 
                res = 2 * d.Ek / (d.v * d.v); 
                steps+=add("Massa", `$$m = \\frac{2 E_k}{v^2} = \\mathbf{${res.toFixed(2)}}$$`); 
            } 
            else if(inc==='v') { 
                if(d.m===0) return {error:"Massa zero. Velocità non definita."};
                // Assumiamo v > 0
                res = Math.sqrt(2 * d.Ek / d.m);
                steps+=add("Velocità", `$$v = \\sqrt{\\frac{2 E_k}{m}} = \\mathbf{${res.toFixed(2)}}$$`);
            }
            
            // Per la simulazione, useremo una semplice animazione Newtone-like
            let simV = (inc === 'v' ? res : d.v);
            return { val: res, text: steps, sim: { type:'kinetic', m:d.m, a:0, v:simV, duration:5 } };
        }
    },
    // 8. POTENZA ELETTRICA
    {
        id: "power", cat: "Circuiti Elettrici", titolo: "Potenza Elettrica (Legge di Joule)",
        teoria: `
            <h3>Potenza</h3>
            <p>La potenza elettrica ($P$) è l'energia dissipata per unità di tempo. È il prodotto di Tensione e Corrente.</p>
            <div style="background:var(--input-bg);padding:15px;border-radius:10px;border:1px solid var(--border);margin:15px 0;">
                $$P = V \\cdot I = I^2 \\cdot R = \\frac{V^2}{R}$$
            </div>`,
        variabili: [
            { id: "V", nome: "Tensione (V)", type: "voltage", unit: "V", default: 12 },
            { id: "I", nome: "Corrente (I)", type: "current", unit: "A", default: 2 },
            { id: "P", nome: "Potenza (P)", type: "power", unit: "W", default: 24, isResult: true }
        ],
        calcola: (d, inc) => {
            let res=0, steps="";
            const add = (t, f) => `<div class="step-item"><div class="step-title">${t}</div>${f}</div>`;
            
            if(inc==='P') { 
                res = d.V * d.I; 
                steps+=add("Formula $P = V \\cdot I$", `$$P = ${d.V.toFixed(2)} \\cdot ${d.I.toFixed(2)} = \\mathbf{${res.toFixed(2)}}$$`); 
            } 
            else if(inc==='V') { 
                if(d.I===0) return {error:"Corrente zero. Tensione non calcolabile."};
                res = d.P / d.I; 
                steps+=add("Formula Inversa ($V = P/I$)", `$$V = \\frac{${d.P.toFixed(2)}}{${d.I.toFixed(2)}} = \\mathbf{${res.toFixed(2)}}$$`);
            }
            else if(inc==='I') { 
                if(d.V===0) return {error:"Tensione zero. Corrente non calcolabile."};
                res = d.P / d.V;
                steps+=add("Formula Inversa ($I = P/V$)", `$$I = \\frac{${d.P.toFixed(2)}}{${d.V.toFixed(2)}} = \\mathbf{${res.toFixed(2)}}$$`);
            }
            
            // Simula come Legge di Ohm (circuito statico)
            return { val: res, text: steps, sim: { type:'ohm', R:d.V/d.I, I:(inc==='I'?res:d.I), V:(inc==='V'?res:d.V), duration:10 } };
        }
    },
    // 9. PENDOLO SEMPLICE (Versione Didattica Definitiva)
    {
        id: "pendulum", cat: "Dinamica", titolo: "Il Pendolo Semplice",
        teoria: `
            <h3>Moto Armonico</h3>
            <p>Il pendolo semplice è un sistema ideale costituito da una massa puntiforme appesa a un filo inestensibile.</p>
            <div style="background:var(--input-bg);padding:15px;border-radius:10px;border:1px solid var(--border);margin:15px 0;">
                $$T = 2\\pi \\sqrt{\\frac{L}{g}}$$
            </div>
            <p>Il periodo $T$ dipende dalla lunghezza $L$ e dalla gravità $g$, ma è <strong>indipendente dalla massa</strong>.</p>`,
        variabili: [
            { id: "L", nome: "Lunghezza (L)", type: "length", unit: "m", default: 1.5 },
            { id: "g", nome: "Gravità (g)", type: "accel", unit: "m/s²", default: 9.81 },
            { id: "m", nome: "Massa (m)", type: "mass", unit: "kg", default: 2 },
            { id: "T", nome: "Periodo (T)", type: "time", unit: "s", default: 0, isResult: true }
        ],
        calcola: (d, inc) => {
            let res = 0, steps = "";
            const pi = Math.PI;
            const add = (t, f) => `<div class="step-item"><div class="step-title">${t}</div>${f}</div>`;
            let visualMass = d.m || 2; 

            // CONTROLLI DIDATTICI PRELIMINARI
            // Verifichiamo subito se i dati hanno senso fisico
            if (d.g <= 0.0001) return { error: "L'accelerazione di gravità (g) deve essere positiva. Senza gravità, il pendolo non oscilla ma fluttua!" };
            
            // 1. Calcolo del Periodo
            if (inc === 'T') {
                if (d.L <= 0) return { error: "La lunghezza del filo (L) deve essere maggiore di zero. Se non c'è filo, non c'è pendolo." };
                
                res = 2 * pi * Math.sqrt(d.L / d.g);
                steps += add("Formula", `$$T = 2\\pi \\sqrt{\\frac{L}{g}}$$`);
                steps += add("Sostituzione", `$$T = 2\\cdot${pi.toFixed(3)} \\cdot \\sqrt{\\frac{${d.L}}{${d.g}}}$$`);
                steps += add("Risultato", `$$T = \\mathbf{${res.toFixed(3)} \\text{ s}}$$`);
            }
            // 2. Calcolo della Lunghezza
            else if (inc === 'L') {
                if (d.T <= 0) return { error: "Il periodo (T) deve essere maggiore di zero. Un'oscillazione richiede tempo." };
                
                res = d.g * Math.pow(d.T / (2 * pi), 2);
                steps += add("Formula Inversa", `$$L = g \\left(\\frac{T}{2\\pi}\\right)^2$$`);
                steps += add("Sostituzione", `$$L = ${d.g} \\cdot \\left(\\frac{${d.T}}{${(2*pi).toFixed(3)}}\\right)^2$$`);
                steps += add("Risultato", `$$L = \\mathbf{${res.toFixed(3)} \\text{ m}}$$`);
            }
            // 3. Calcolo della Gravità
            else if (inc === 'g') {
                if (d.L <= 0) return { error: "La lunghezza deve essere positiva." };
                if (d.T <= 0) return { error: "Il periodo deve essere positivo." };

                res = d.L * Math.pow(2 * pi / d.T, 2);
                steps += add("Formula Inversa", `$$g = L \\left(\\frac{2\\pi}{T}\\right)^2$$`);
                steps += add("Risultato", `$$g = \\mathbf{${res.toFixed(3)} \\text{ m/s}^2}$$`);
            }
            // 4. Massa (Solo spiegazione)
            else if (inc === 'm') {
                res = 2.00; visualMass = res; 
                steps += `
                <div class="step-item" style="border-left: 4px solid #f59e0b; background: var(--input-bg); padding: 10px; border-radius: 4px;">
                    <div class="step-title" style="color: #d97706; display:flex; align-items:center; gap:5px;">
                        <span class="material-icons-round" style="font-size:18px;">info</span> 
                        Indipendenza della Massa
                    </div>
                    <p style="margin-top:5px; font-size:0.95rem;">
                        Il periodo di un pendolo semplice <strong>non dipende dalla massa</strong>. 
                        Possiamo inserire qualsiasi valore (es. 2 kg) e l'oscillazione sarà identica.
                    </p>
                </div>`;
            }

            const simL = (inc === 'L') ? res : d.L;
            const simG = (inc === 'g') ? res : d.g;
            const truePeriod = 2 * pi * Math.sqrt(simL / simG);

            return { 
                val: res, 
                text: steps, 
                sim: { type: 'pendulum', L: simL, g: simG, T: truePeriod, m: visualMass, duration: 10 } 
            };
        }
    },
    // 10. PRINCIPIO DI ARCHIMEDE (Fixed: Formula & Logic)
    {
        id: "archimedes", cat: "Fluidi", titolo: "Principio di Archimede",
        teoria: `
            <h3>Galleggiamento</h3>
            <p>Un corpo immerso in un fluido riceve una spinta verticale verso l'alto (Forza d'Archimede) pari al peso del volume di fluido spostato.</p>
            
            <div style="background:var(--input-bg); padding:20px; border-radius:10px; border:1px solid var(--border); margin:20px 0; text-align:center; font-size:1.1rem;">
                $$ F_A = \\rho_{fl} \\cdot g \\cdot V $$
            </div>
            
            <ul style="line-height:1.8;">
                <li><strong>$F_A$</strong>: Forza d'Archimede (Newton)</li>
                <li><strong>$\\rho_{fl}$</strong>: Densità del fluido ($kg/m^3$)</li>
                <li><strong>$V$</strong>: Volume immerso ($m^3$)</li>
            </ul>`,
        variabili: [
            { id: "rho_f", nome: "Densità Fluido", type: "mass", unit: "kg/m³", default: 1000 },
            { id: "V", nome: "Volume Immerso", type: "volume", unit: "m³", default: 0.05 },
            { id: "g", nome: "Gravità", type: "accel", unit: "m/s²", default: 9.81 },
            { id: "rho_o", nome: "Densità Oggetto", type: "mass", unit: "kg/m³", default: 500 },
            { id: "S", nome: "Forza d'Archimede", type: "force", unit: "N", default: 0, isResult: true }
        ],
        calcola: (d, inc) => {
            let res = 0, steps = "";
            const add = (t, f) => `<div class="step-item"><div class="step-title">${t}</div>${f}</div>`;

            if(d.rho_f <= 0) return { error: "La densità del fluido deve essere positiva." };
            
            // 1. Calcolo Forza
            if (inc === 'S') {
                res = d.rho_f * d.g * d.V;
                steps += add("Formula", `$$F_A = \\rho_{fl} \\cdot g \\cdot V$$`);
                steps += add("Sostituzione", `$$F_A = ${d.rho_f} \\cdot ${d.g} \\cdot ${d.V} = \\mathbf{${res.toFixed(2)} \\text{ N}}$$`);
            }
            // 2. Calcolo Densità Fluido
            else if (inc === 'rho_f') {
                if(d.S <= 0 || d.V <= 0) return { error: "Forza e Volume devono essere positivi." };
                res = d.S / (d.g * d.V);
                steps += add("Formula Inversa", `$$\\rho_{fl} = \\frac{F_A}{g \\cdot V}$$`);
                steps += add("Risultato", `$$\\rho_{fl} = \\mathbf{${res.toFixed(2)} \\text{ kg/m}^3}$$`);
            }
            // 3. Calcolo Volume
            else if (inc === 'V') {
                if(d.S <= 0) return { error: "La forza deve essere positiva." };
                res = d.S / (d.rho_f * d.g);
                steps += add("Formula Inversa", `$$V = \\frac{F_A}{\\rho_{fl} \\cdot g}$$`);
                steps += add("Risultato", `$$V = \\mathbf{${res.toExponential(3)} \\text{ m}^3}$$`);
            }
            // 4. Parametro Densità Oggetto
            else if (inc === 'rho_o') {
                res = 500; 
                steps += `<div class="step-item" style="border-left:4px solid #3b82f6;background:var(--input-bg);padding:10px;"><p>La densità dell'oggetto serve solo per determinare se galleggia o affonda nella simulazione.</p></div>`;
            }

            const simRhoF = (inc==='rho_f') ? res : d.rho_f;
            const simV = (inc==='V') ? res : d.V;
            const simS = (inc==='S') ? res : (simRhoF * d.g * simV);
            
            return { 
                val: res, 
                text: steps, 
                sim: { type: 'archimedes', rho_f: simRhoF, rho_o: d.rho_o, V: simV, g: d.g, S: simS, duration: 10 } 
            };
        }
    },
    // 11. LEGGE DI COULOMB (Elettrostatica)
    {
        id: "coulomb", cat: "Elettrostatica", titolo: "Legge di Coulomb",
        teoria: `
            <h3>Forza Elettrica</h3>
            <p>La forza tra due cariche puntiformi è direttamente proporzionale al prodotto delle cariche e inversamente proporzionale al quadrato della distanza.</p>
            
            <div style="background:var(--input-bg); padding:20px; border-radius:10px; border:1px solid var(--border); margin:20px 0; text-align:center; font-size:1.1rem;">
                $$ F = k_e \\cdot \\frac{|q_1 \\cdot q_2|}{r^2} $$
            </div>
            
            <ul style="line-height:1.8;">
                <li><strong>$F$</strong>: Forza elettrica (N)</li>
                <li><strong>$q_1, q_2$</strong>: Cariche elettriche (C)</li>
                <li><strong>$r$</strong>: Distanza tra le cariche (m)</li>
                <li><strong>$k_e$</strong>: Costante di Coulomb ($\\approx 8.99 \\cdot 10^9 \\text{ N m}^2/\\text{C}^2$)</li>
            </ul>
            <p><strong>Regola dei Segni:</strong> Cariche uguali si respingono, cariche opposte si attraggono.</p>`,
        variabili: [
            { id: "q1", nome: "Carica 1 (q₁)", type: "charge", unit: "C", default: 0.000005 }, // 5 microCoulomb
            { id: "q2", nome: "Carica 2 (q₂)", type: "charge", unit: "C", default: -0.000005 },
            { id: "r", nome: "Distanza (r)", type: "length", unit: "m", default: 0.5 },
            { id: "F", nome: "Forza (F)", type: "force", unit: "N", default: 0, isResult: true }
        ],
        calcola: (d, inc) => {
            let res = 0, steps = "";
            const k = 8.98755e9; // Costante di Coulomb
            const add = (t, f) => `<div class="step-item"><div class="step-title">${t}</div>${f}</div>`;

            // Controlli di sicurezza
            if(inc !== 'r' && d.r <= 0) return { error: "La distanza (r) deve essere maggiore di zero. Se r=0, la forza è infinita!" };

            // 1. Calcolo Forza
            if (inc === 'F') {
                const prod = Math.abs(d.q1 * d.q2);
                res = k * (prod / (d.r * d.r));
                
                // Determina direzione
                const attrattiva = (d.q1 * d.q2) < 0;
                const tipo = attrattiva ? "Attrattiva (Segni opposti)" : "Repulsiva (Segni uguali)";
                
                steps += add("Formula", `$$F = k_e \\frac{|q_1 q_2|}{r^2}$$`);
                steps += add("Sostituzione", `$$F = (8.99 \\cdot 10^9) \\cdot \\frac{|${d.q1.toExponential(2)} \\cdot ${d.q2.toExponential(2)}|}{${d.r}^2}$$`);
                steps += add("Risultato", `$$F = \\mathbf{${res.toExponential(3)} \\text{ N}}$$`);
                steps += `<div class="step-item" style="border-left:4px solid #8b5cf6; background:var(--input-bg); padding:10px;"><strong>Natura della Forza:</strong> ${tipo}</div>`;
            }
            // 2. Calcolo Distanza
            else if (inc === 'r') {
                if(d.F <= 0) return { error: "La forza deve essere un valore positivo (modulo)." };
                if(d.q1 === 0 || d.q2 === 0) return { error: "Le cariche devono essere diverse da zero." };
                
                const prod = Math.abs(d.q1 * d.q2);
                res = Math.sqrt((k * prod) / d.F);
                
                steps += add("Formula Inversa", `$$r = \\sqrt{\\frac{k_e \\cdot |q_1 q_2|}{F}}$$`);
                steps += add("Risultato", `$$r = \\mathbf{${res.toFixed(3)} \\text{ m}}$$`);
            }
            // 3. Calcolo Carica 1 (o 2)
            else if (inc === 'q1' || inc === 'q2') {
                if(d.F <= 0) return { error: "La forza deve essere positiva." };
                const knownQ = (inc === 'q1') ? d.q2 : d.q1;
                if(knownQ === 0) return { error: "L'altra carica non può essere zero." };
                
                // Calcoliamo il modulo della carica mancante
                res = (d.F * d.r * d.r) / (k * Math.abs(knownQ));
                
                steps += add("Formula Inversa (Modulo)", `$$|q| = \\frac{F \\cdot r^2}{k_e \\cdot |q_{noto}|}$$`);
                steps += add("Risultato (Modulo)", `$$|q| = \\mathbf{${res.toExponential(3)} \\text{ C}}$$`);
                steps += `<div class="step-item"><small>Nota: Il calcolo restituisce il valore assoluto. Il segno dipende se la forza desiderata è attrattiva o repulsiva.</small></div>`;
            }

            // Parametri Simulazione
            const simF = (inc === 'F') ? res : d.F;
            const simR = (inc === 'r') ? res : d.r;
            const simQ1 = (inc === 'q1') ? res : d.q1;
            const simQ2 = (inc === 'q2') ? res : d.q2;

            return { 
                val: res, 
                text: steps, 
                sim: { type: 'coulomb', q1: simQ1, q2: simQ2, r: simR, F: simF, duration: 10 } 
            };
        }
    },
    // 12. GAS PERFETTI (Termodinamica)
    {
        id: "gas", cat: "Termodinamica", titolo: "Legge dei Gas Perfetti",
        teoria: `
            <h3>Equazione di Stato</h3>
            <p>Descrive la relazione tra pressione, volume, temperatura e quantità di un gas ideale.</p>
            
            <div style="background:var(--input-bg); padding:15px; border-radius:10px; border:1px solid var(--border); margin:15px 0; text-align:center; font-size:1.1rem;">
                $$P \\cdot V = n \\cdot R \\cdot T$$
            </div>
            
            <ul style="line-height:1.6;">
                <li><strong>$P$</strong>: Pressione (Pascal)</li>
                <li><strong>$V$</strong>: Volume ($m^3$)</li>
                <li><strong>$n$</strong>: Moli di gas (mol)</li>
                <li><strong>$T$</strong>: Temperatura assoluta (Kelvin)</li>
                <li><strong>$R$</strong>: Costante dei gas ($8.314 \\text{ J}/\\text{mol K}$)</li>
            </ul>
            <p><strong>Nota:</strong> La temperatura deve essere sempre espressa in <strong>Kelvin</strong>.</p>`,
        variabili: [
            { id: "P", nome: "Pressione (P)", type: "pressure", unit: "Pa", default: 101325 }, // 1 atm
            { id: "V", nome: "Volume (V)", type: "volume", unit: "m³", default: 0.024 },
            { id: "n", nome: "Moli (n)", type: "const", unit: "mol", default: 1 },
            { id: "T", nome: "Temperatura (T)", type: "temperature", unit: "K", default: 0, isResult: true } // Incognita default
        ],
        calcola: (d, inc) => {
            let res = 0, steps = "";
            const R = 8.314;
            const add = (t, f) => `<div class="step-item"><div class="step-title">${t}</div>${f}</div>`;

            // Controlli Fisici
            if (inc !== 'T' && d.T <= 0) return { error: "La temperatura assoluta (Kelvin) deve essere > 0." };
            if (inc !== 'n' && d.n <= 0) return { error: "Le moli devono essere > 0." };
            if (inc !== 'V' && d.V <= 0) return { error: "Il volume deve essere > 0." };
            if (inc !== 'P' && d.P <= 0) return { error: "La pressione deve essere > 0." };

            // 1. Calcolo Temperatura
            if (inc === 'T') {
                res = (d.P * d.V) / (d.n * R);
                steps += add("Formula Inversa", `$$T = \\frac{P \\cdot V}{n \\cdot R}$$`);
                steps += add("Sostituzione", `$$T = \\frac{${d.P.toFixed(0)} \\cdot ${d.V.toFixed(3)}}{${d.n} \\cdot 8.314}$$`);
                steps += add("Risultato", `$$T = \\mathbf{${res.toFixed(2)} \\text{ K}}$$`);
            }
            // 2. Calcolo Pressione
            else if (inc === 'P') {
                res = (d.n * R * d.T) / d.V;
                steps += add("Formula Inversa", `$$P = \\frac{n \\cdot R \\cdot T}{V}$$`);
                steps += add("Risultato", `$$P = \\mathbf{${res.toFixed(0)} \\text{ Pa}}$$`);
            }
            // 3. Calcolo Volume
            else if (inc === 'V') {
                res = (d.n * R * d.T) / d.P;
                steps += add("Formula Inversa", `$$V = \\frac{n \\cdot R \\cdot T}{P}$$`);
                steps += add("Risultato", `$$V = \\mathbf{${res.toExponential(3)} \\text{ m}^3}$$`);
            }
            // 4. Calcolo Moli
            else if (inc === 'n') {
                res = (d.P * d.V) / (R * d.T);
                steps += add("Formula Inversa", `$$n = \\frac{P \\cdot V}{R \\cdot T}$$`);
                steps += add("Risultato", `$$n = \\mathbf{${res.toFixed(3)} \\text{ mol}}$$`);
            }

            // Prepariamo i dati per la simulazione
            // Usiamo i valori calcolati o quelli di input
            const sP = (inc==='P')?res:d.P;
            const sV = (inc==='V')?res:d.V;
            const sT = (inc==='T')?res:d.T;
            const sn = (inc==='n')?res:d.n;

            return { 
                val: res, 
                text: steps, 
                sim: { type: 'gas', P: sP, V: sV, T: sT, n: sn, duration: 10 } 
            };
        }
    },
    // 13. EFFETTO DOPPLER (Fixed & Reversible)
    {
        id: "doppler ", cat: "Onde e Suono", titolo: "Effetto Doppler (Avvicinamento)",
        teoria: `
            <h3>Sorgente in Movimento</h3>
            <p>Quando una sorgente sonora si avvicina, i fronti d'onda si comprimono, aumentando la frequenza percepita.</p>
            <div style="background:var(--input-bg); padding:15px; border-radius:10px; border:1px solid var(--border); margin:15px 0; text-align:center;">
                $$ f_{obs} = f_{src} \\cdot \\frac{v}{v - v_s} $$
            </div>`,
        variabili: [
            { id: "f_src", nome: "Freq. Sorgente", type: "frequency", unit: "Hz", default: 400 },
            { id: "v_s", nome: "Vel. Sorgente", type: "speed", unit: "m/s", default: 40 }, 
            { id: "v", nome: "Vel. Suono", type: "speed", unit: "m/s", default: 343 },
            { id: "f_obs", nome: "Freq. Percepita", type: "frequency", unit: "Hz", default: 0, isResult: true }
        ],
        calcola: (d, inc) => {
            let res = 0, steps = "";
            const add = (t, f) => `<div class="step-item"><div class="step-title">${t}</div>${f}</div>`;

            if (d.v <= 0) return { error: "La velocità del suono deve essere > 0." };
            
            // 1. Frequenza Osservata
            if (inc === 'f_obs') {
                if (Math.abs(d.v - d.v_s) < 0.1) return { error: "Bang Supersonico!" };
                res = d.f_src * (d.v / (d.v - d.v_s));
                steps += add("Formula", `$$f_{obs} = f_{src} \\cdot \\frac{v}{v - v_s}$$`);
                steps += add("Risultato", `$$f_{obs} = \\mathbf{${res.toFixed(1)} \\text{ Hz}}$$`);
            }
            // 2. Velocità Sorgente
            else if (inc === 'v_s') {
                res = d.v * (1 - (d.f_src / d.f_obs));
                steps += add("Formula Inversa", `$$v_s = v \\cdot (1 - f_{src}/f_{obs})$$`);
                steps += add("Risultato", `$$v_s = \\mathbf{${res.toFixed(1)} \\text{ m/s}}$$`);
            }
            // 3. Frequenza Sorgente
            else if (inc === 'f_src') {
                res = d.f_obs * ((d.v - d.v_s) / d.v);
                steps += add("Formula Inversa", `$$f_{src} = f_{obs} \\cdot \\frac{v - v_s}{v}$$`);
                steps += add("Risultato", `$$f_{src} = \\mathbf{${res.toFixed(1)} \\text{ Hz}}$$`);
            }
            // 4. Velocità Suono (Nuovo!)
            else if (inc === 'v') {
                // f_obs = f_src * v / (v - vs)  => f_obs(v - vs) = f_src * v
                // f_obs*v - f_obs*vs = f_src*v => v(f_obs - f_src) = f_obs*vs
                // v = (f_obs * vs) / (f_obs - f_src)
                res = (d.f_obs * d.v_s) / (d.f_obs - d.f_src);
                steps += add("Formula Inversa", `$$v = \\frac{f_{obs} \\cdot v_s}{f_{obs} - f_{src}}$$`);
                steps += add("Risultato", `$$v = \\mathbf{${res.toFixed(1)} \\text{ m/s}}$$`);
            }

            // Dati per la simulazione
            const simFobs = (inc === 'f_obs') ? res : d.f_obs;
            
            return { 
                val: res, text: steps, 
                // Passiamo f_obs alla simulazione per mostrarlo visivamente!
                sim: { type: 'doppler', f: d.f_src, v: d.v, vs: d.v_s, f_obs: simFobs, duration: 10 } 
            };
        }
    },
    // 14. EFFETTO DOPPLER (ALLONTANAMENTO)
    {
        id: "doppler_away", cat: "Onde e Suono", titolo: "Effetto Doppler (Allontanamento)",
        teoria: `
            <h3>Sorgente in Allontanamento</h3>
            <p>Quando una sorgente sonora si allontana, le onde si "stirano", causando una diminuzione della frequenza percepita (suono più grave).</p>
            
            <div style="background:var(--input-bg); padding:15px; border-radius:10px; border:1px solid var(--border); margin:15px 0; text-align:center;">
                $$ f_{obs} = f_{src} \\cdot \\frac{v}{v + v_s} $$
            </div>
            
            <ul style="line-height:1.6;">
                <li><strong>Nota il Segno:</strong> Al denominatore c'è un PIÙ ($+$).</li>
                <li><strong>Risultato:</strong> $f_{obs}$ sarà sempre minore di $f_{src}$.</li>
            </ul>`,
        variabili: [
            { id: "f_src", nome: "Freq. Sorgente", type: "frequency", unit: "Hz", default: 400 },
            { id: "v_s", nome: "Vel. Sorgente", type: "speed", unit: "m/s", default: 40 }, 
            { id: "v", nome: "Vel. Suono", type: "speed", unit: "m/s", default: 343 },
            { id: "f_obs", nome: "Freq. Percepita", type: "frequency", unit: "Hz", default: 0, isResult: true }
        ],
        calcola: (d, inc) => {
            let res = 0, steps = "";
            const add = (t, f) => `<div class="step-item"><div class="step-title">${t}</div>${f}</div>`;

            if (d.v <= 0) return { error: "La velocità del suono deve essere > 0." };
            
            // 1. Frequenza Osservata
            if (inc === 'f_obs') {
                res = d.f_src * (d.v / (d.v + d.v_s));
                steps += add("Formula", `$$f_{obs} = f_{src} \\cdot \\frac{v}{v + v_s}$$`);
                steps += add("Sostituzione", `$$f_{obs} = ${d.f_src} \\cdot \\frac{${d.v}}{${d.v} + ${d.v_s}}$$`);
                steps += add("Risultato", `$$f_{obs} = \\mathbf{${res.toFixed(1)} \\text{ Hz}}$$`);
            }
            // 2. Velocità Sorgente
            else if (inc === 'v_s') {
                if (d.f_obs >= d.f_src) return { error: "In allontanamento, la frequenza percepita deve essere MINORE di quella emessa." };
                // Formula inversa: v_s = v * (f_src / f_obs - 1)
                res = d.v * ((d.f_src / d.f_obs) - 1);
                steps += add("Formula Inversa", `$$v_s = v \\cdot \\left(\\frac{f_{src}}{f_{obs}} - 1\\right)$$`);
                steps += add("Risultato", `$$v_s = \\mathbf{${res.toFixed(1)} \\text{ m/s}}$$`);
            }
            // 3. Frequenza Sorgente
            else if (inc === 'f_src') {
                res = d.f_obs * ((d.v + d.v_s) / d.v);
                steps += add("Formula Inversa", `$$f_{src} = f_{obs} \\cdot \\frac{v + v_s}{v}$$`);
                steps += add("Risultato", `$$f_{src} = \\mathbf{${res.toFixed(1)} \\text{ Hz}}$$`);
            }

            const simFobs = (inc === 'f_obs') ? res : d.f_obs;
            
            return { 
                val: res, text: steps, 
                // Usiamo un nuovo tipo 'doppler_away' per l'animazione speculare
                sim: { type: 'doppler_away', f: d.f_src, v: d.v, vs: d.v_s, f_obs: simFobs, duration: 10 } 
            };
        }
    },
    // 15. CAMPO MAGNETICO (Filo Rettilineo)
    {
        id: "biot", cat: "Magnetismo", titolo: "Campo Magnetico (Filo)",
        teoria: `
            <h3>Legge di Biot-Savart</h3>
            <p>Un filo rettilineo infinito percorso da corrente genera un campo magnetico $B$ le cui linee di forza sono circonferenze concentriche al filo.</p>
            
            <div style="background:var(--input-bg); padding:15px; border-radius:10px; border:1px solid var(--border); margin:15px 0; text-align:center;">
                $$ B = \\frac{\\mu_0 \\cdot I}{2\\pi \\cdot r} $$
            </div>
            
            <ul style="line-height:1.6;">
                <li><strong>$B$</strong>: Campo Magnetico (Tesla)</li>
                <li><strong>$\\mu_0$</strong>: Permeabilità magnetica ($4\\pi \\cdot 10^{-7} \\text{ T m/A}$)</li>
                <li><strong>$I$</strong>: Corrente elettrica (Ampere)</li>
                <li><strong>$r$</strong>: Distanza dal filo (metri)</li>
            </ul>
            <p><strong>Regola Mano Destra:</strong> Se il pollice segue la corrente, le dita indicano il verso del campo magnetico.</p>`,
        variabili: [
            { id: "I", nome: "Corrente (I)", type: "current", unit: "A", default: 5 },
            { id: "r", nome: "Distanza (r)", type: "length", unit: "m", default: 0.1 },
            { id: "B", nome: "Campo (B)", type: "magnetic", unit: "µT", default: 0, isResult: true }
        ],
        calcola: (d, inc) => {
            let res = 0, steps = "";
            const mu0 = 4 * Math.PI * 1e-7;
            const add = (t, f) => `<div class="step-item"><div class="step-title">${t}</div>${f}</div>`;

            if (d.r <= 0 && inc !== 'r') return { error: "La distanza deve essere > 0." };

            // 1. Calcolo Campo B
            if (inc === 'B') {
                res = (mu0 * d.I) / (2 * Math.PI * d.r);
                // Gestione segno per output numerico (spesso si usa il modulo)
                const valShow = Math.abs(res);
                
                steps += add("Formula", `$$B = \\frac{\\mu_0 \\cdot I}{2\\pi \\cdot r}$$`);
                steps += add("Sostituzione", `$$B = \\frac{(4\\pi \\cdot 10^{-7}) \\cdot ${d.I}}{2\\pi \\cdot ${d.r}}$$`);
                steps += add("Risultato", `$$B = \\mathbf{${valShow.toExponential(2)} \\text{ T}}$$`);
            }
            // 2. Calcolo Corrente I
            else if (inc === 'I') {
                // I = B * 2pi * r / mu0
                res = (d.B * 2 * Math.PI * d.r) / mu0;
                steps += add("Formula Inversa", `$$I = \\frac{B \\cdot 2\\pi \\cdot r}{\\mu_0}$$`);
                steps += add("Risultato", `$$I = \\mathbf{${res.toFixed(2)} \\text{ A}}$$`);
            }
            // 3. Calcolo Distanza r
            else if (inc === 'r') {
                if (d.B === 0) return { error: "Il campo magnetico non può essere zero per calcolare la distanza." };
                // r = mu0 * I / (2pi * B)
                res = (mu0 * d.I) / (2 * Math.PI * d.B);
                steps += add("Formula Inversa", `$$r = \\frac{\\mu_0 \\cdot I}{2\\pi \\cdot B}$$`);
                steps += add("Risultato", `$$r = \\mathbf{${Math.abs(res).toFixed(4)} \\text{ m}}$$`);
            }

            // Simulazione usa sempre I per la direzione e r per il posizionamento sonda
            const simI = (inc==='I') ? res : d.I;
            const simR = (inc==='r') ? res : d.r;
            
            return { 
                val: Math.abs(res), // Ritorniamo sempre modulo nel campo numerico principale
                text: steps, 
                sim: { type: 'biot', I: simI, r: simR, B: res, duration: 10 } 
            };
        }
    },
   // ---------------------------------------------------------
    // 16. PIANO INCLINATO (Analisi Fisica Corretta)
    // ---------------------------------------------------------
    {
        id: "piano_inclinato", 
        cat: "Dinamica", 
        titolo: "Piano Inclinato",
        teoria: `
            <h3>Dinamica e Attrito</h3>
            <p>Un corpo di massa $m$ su un piano inclinato è soggetto alla forza peso $P = m \\cdot g$. Le componenti sono:</p>
            <ul>
                <li><strong>Parallela:</strong> $P_{\\parallel} = m g \\sin\\theta$ (diretta lungo il piano).</li>
                <li><strong>Perpendicolare:</strong> $P_{\\perp} = m g \\cos\\theta$ (preme sulla superficie).</li>
            </ul>
            <p>Il moto inizia solo se $P_{\\parallel} > \\mu_s P_{\\perp}$. Una volta in movimento, l'accelerazione è:</p>
            <div style="background:var(--input-bg); padding:15px; border-radius:10px; margin:15px 0; text-align:center;">
                $$a = g (\\sin\\theta - \\mu_k \\cos\\theta)$$
            </div>
            <p>Nota: L'accelerazione è indipendente dalla massa $m$.</p>`,
        variabili: [
            { id: "m", nome: "Massa (m)", type: "mass", unit: "kg", default: 2 }, // Solo Input
            { id: "theta", nome: "Angolo (θ)", type: "const", unit: "°", default: 30, isResult: true },
            { id: "mu_s", nome: "Coeff. Statico (μs)", type: "const", unit: "", default: 0.5 },
            { id: "mu_k", nome: "Coeff. Dinamico (μk)", type: "const", unit: "", default: 0.3, isResult: true },
            { id: "a", nome: "Accelerazione (a)", type: "accel", unit: "m/s²", default: 0, isResult: true }
        ],
        calcola: (d, inc) => {
            const g = 9.81;
            const add = (t, f) => `<div class="step-item"><div class="step-title">${t}</div>${f}</div>`;
            let res = 0, steps = "", currentFa = 0, accelReal = 0;

            const rad = d.theta * Math.PI / 180;
            const pPar = d.m * g * Math.sin(rad);
            const pPerp = d.m * g * Math.cos(rad);
            const fsMax = d.mu_s * pPerp;
            const fk = d.mu_k * pPerp;

            // Logica di scivolamento
            if (pPar > fsMax && pPar > fk) {
                accelReal = (pPar - fk) / d.m;
                currentFa = fk;
            } else {
                accelReal = 0;
                currentFa = pPar; // Attrito statico bilancia il peso
            }

            if (inc === 'a') {
                res = accelReal;
                steps += add("Componenti del Peso", `$$P_{\\parallel} = m g \\sin\\theta = ${pPar.toFixed(2)}N$$ $$P_{\\perp} = m g \\cos\\theta = ${pPerp.toFixed(2)}N$$`);
                if (res === 0) {
                    steps += add("Verifica Statica", `$$P_{\\parallel} (${pPar.toFixed(2)}N) \\le f_{s,max} (${fsMax.toFixed(2)}N)$$`);
                    steps += add("Conclusione", "Il corpo rimane **fermo**.");
                } else {
                    steps += add("Calcolo accelerazione", `$$a = g (\\sin\\theta - \\mu_k \\cos\\theta) = \\mathbf{${res.toFixed(2)} m/s^2}$$`);
                }
            } 
            else if (inc === 'theta') {
                // Risoluzione per theta: a/g = sin(th) - mu*cos(th)
                const k = d.a / g;
                const mu = d.mu_k;
                const r = Math.sqrt(1 + mu * mu);
                if (Math.abs(k / r) > 1) return { error: "Parametri impossibili: accelerazione non raggiungibile." };
                const angleRad = Math.asin(k / r) + Math.atan(mu);
                res = angleRad * 180 / Math.PI;
                steps += add("Risoluzione Trigonometrica", `$$\\theta = \\arcsin\\left(\\frac{a}{g\\sqrt{1+\\mu_k^2}}\\right) + \\arctan(\\mu_k)$$`);
                steps += add("Risultato", `$$\\theta = \\mathbf{${res.toFixed(1)}°}$$`);
            }
            else if (inc === 'mu_k') {
                res = (Math.sin(rad) - (d.a / g)) / Math.cos(rad);
                if (res < 0) res = 0;
                steps += add("Formula Inversa", `$$\\mu_k = \\tan\\theta - \\frac{a}{g \\cos\\theta}$$`);
                steps += add("Risultato", `$$\\mu_k = \\mathbf{${res.toFixed(3)}}$$`);
            }

            // Forza d'attrito sempre mostrata nei passaggi
            steps += `<div class="result-highlight">Forza d'Attrito Calcolata: <strong>${currentFa.toFixed(2)} N</strong></div>`;

            return { 
                val: res, 
                text: steps, 
                sim: { type: 'piano', theta: (inc === 'theta' ? res : d.theta), a: (inc === 'a' ? res : d.a), Fa: currentFa } 
            };
        }
    },
// ---------------------------------------------------------
// 17. LEGGE DI TORRICELLI (Versione Pulita)
// ---------------------------------------------------------
{
    id: "torricelli",
    cat: "Fluidi",
    titolo: "Legge di Torricelli",
    teoria: `
        <h3>Efflusso da un foro</h3>
        <p>La velocità di uscita dipende dall'altezza dell'acqua sopra il foro ($h$). La distanza raggiunta (gittata) dipende dall'altezza di caduta ($H$).</p>
        <div style="background:var(--input-bg); padding:10px; border-radius:8px; margin:10px 0;">
            $$v = \\sqrt{2 g h}$$
            $$x = v \\cdot \\sqrt{2 H / g}$$
        </div>`,
    variabili: [
        { id: "h", nome: "Acqua sopra foro (h)", type: "length", unit: "m", default: 2 },
        { id: "H", nome: "Altezza dal suolo (H)", type: "length", unit: "m", default: 3 },
        { id: "x", nome: "Gittata e Velocità", type: "length", unit: "m", default: 0, isResult: true }
    ],
    calcola: (d, inc) => {
        const g = 9.81;
        const add = (t, f) => `<div class="step-item"><div class="step-title">${t}</div>${f}</div>`;
        let res = 0, steps = "";

        // Calcoli diretti (Geometria -> Fisica)
        const v_out = Math.sqrt(2 * g * d.h);
        const t_fall = Math.sqrt(2 * d.H / g);
        const range = v_out * t_fall;

        // Unico scenario di calcolo: Risultati
        res = range;
        
        steps += add("1. Velocità di Uscita", `$$v = \\sqrt{2 \\cdot 9.81 \\cdot ${d.h}} = \\mathbf{${v_out.toFixed(2)} m/s}$$`);
        steps += add("2. Tempo di Caduta", `$$t = \\sqrt{2 \\cdot ${d.H} / 9.81} = ${t_fall.toFixed(2)} s$$`);
        steps += add("3. Gittata (Risultato)", `$$x = v \\cdot t = \\mathbf{${range.toFixed(2)} m}$$`);

        return { 
            val: res, text: steps, 
            sim: { type: 'torricelli', h: d.h, H: d.H, v: v_out, x: range } 
        };
    }
},
// ---------------------------------------------------------
// 18. RIFRAZIONE (Legge di Snell)
// ---------------------------------------------------------
{
    id: "snell",
    cat: "Ottica",
    titolo: "Rifrazione (Legge di Snell)",
    teoria: `
        <h3>La Luce tra due mezzi</h3>
        <p>Quando la luce passa da un mezzo con indice $n_1$ a uno con $n_2$, il raggio devia secondo la legge:</p>
        <div style="background:var(--input-bg); padding:10px; border-radius:8px; margin:10px 0;">
            $$n_1 \\cdot \\sin(\\theta_1) = n_2 \\cdot \\sin(\\theta_2)$$
        </div>
        <p><strong>Riflessione Totale:</strong> Se $n_1 > n_2$ e l'angolo supera l'angolo limite ($\\theta_c = \\arcsin(n_2/n_1)$), la luce non passa ma torna indietro (specchio perfetto).</p>`,
    variabili: [
        { id: "n1", nome: "Indice mezzo 1 (n1)", type: "const", unit: "", default: 1.00 }, // Aria
        { id: "n2", nome: "Indice mezzo 2 (n2)", type: "const", unit: "", default: 1.33 }, // Acqua
        { id: "th1", nome: "Angolo Incidenza (θ1)", type: "const", unit: "°", default: 45 },
        { id: "th2", nome: "Angolo Rifratto (θ2)", type: "const", unit: "°", default: 0, isResult: true }
    ],
    calcola: (d, inc) => {
        const rad = Math.PI / 180;
        const deg = 180 / Math.PI;
        const add = (t, f) => `<div class="step-item"><div class="step-title">${t}</div>${f}</div>`;
        let res = 0, steps = "";
        let isTotalReflection = false;

        // Calcoli preliminari
        const sinTh1 = Math.sin(d.th1 * rad);
        
        // n1 * sin(th1) = n2 * sin(th2)  =>  sin(th2) = (n1/n2) * sin(th1)
        const sinTh2 = (d.n1 / d.n2) * sinTh1;

        if (inc === 'th2') {
            if (Math.abs(sinTh2) > 1) {
                // RIFLESSIONE TOTALE
                isTotalReflection = true;
                res = d.th1; // Torna indietro simmetrico (Riflessione)
                const critAngle = Math.asin(d.n2 / d.n1) * deg;
                steps += add("Verifica Limite", `$$\\sin(\\theta_2) = \\frac{${d.n1}}{${d.n2}} \\cdot \\sin(${d.th1}°) = ${sinTh2.toFixed(3)}$$`);
                steps += add("Stato", `Valore > 1 impossibile. Si verifica la **Riflessione Totale Interna**.`);
                steps += add("Angolo Limite", `$$\\theta_c = \\arcsin(n_2/n_1) = ${critAngle.toFixed(1)}°$$`);
                steps += `<div class="result-highlight">Il raggio viene riflesso interamente a <strong>${d.th1}°</strong></div>`;
            } else {
                // RIFRAZIONE NORMALE
                const th2_rad = Math.asin(sinTh2);
                res = th2_rad * deg;
                steps += add("Formula", `$$n_1 \\sin\\theta_1 = n_2 \\sin\\theta_2$$`);
                steps += add("Sostituzione", `$$\\sin\\theta_2 = \\frac{${d.n1}}{${d.n2}} \\cdot ${sinTh1.toFixed(3)} = ${sinTh2.toFixed(3)}$$`);
                steps += add("Risultato", `$$\\theta_2 = \\arcsin(${sinTh2.toFixed(3)}) = \\mathbf{${res.toFixed(1)}°}$$`);
            }
        } 
        else if (inc === 'n2') {
            // n2 = n1 * sin(th1) / sin(th2)
            const sinTh2Input = Math.sin(d.th2 * rad);
            if(sinTh2Input === 0) return { error: "Impossibile dividere per sin(0)" };
            res = (d.n1 * sinTh1) / sinTh2Input;
            steps += add("Formula Inversa", `$$n_2 = n_1 \\frac{\\sin\\theta_1}{\\sin\\theta_2} = \\mathbf{${res.toFixed(3)}}$$`);
        }

        return { 
            val: res, text: steps, 
            sim: { type: 'snell', n1: d.n1, n2: d.n2, th1: d.th1, th2: (isTotalReflection ? null : res), totalRef: isTotalReflection } 
        };
    }
},
// ---------------------------------------------------------
// 19. GRAVITAZIONE (Velocità Orbitale)
// ---------------------------------------------------------
{
    id: "keplero",
    cat: "Gravitazione",
    titolo: "Orbita e Velocità di Keplero",
    teoria: `
        <h3>Leggi di Keplero e Newton</h3>
        <p>Un corpo in orbita attorno a una massa $M$ varia la sua velocità in base alla distanza $r$ dal centro di massa:</p>
        <div style="background:var(--input-bg); padding:10px; border-radius:8px; margin:10px 0;">
            $$v = \\sqrt{G \\cdot M \\cdot \\left(\\frac{2}{r} - \\frac{1}{a}\\right)}$$
        </div>
        <p>Secondo la <strong>Seconda Legge di Keplero</strong>, il raggio vettore spazza aree uguali in tempi uguali: il pianeta è più veloce al perielio (minima distanza) che all'afelio (massima distanza).</p>`,
    variabili: [
        { id: "M", nome: "Massa Stella (M)", type: "mass", unit: "kg", default: 1.989e30 }, // Massa Sole
        { id: "a_semi", nome: "Semiasse maggiore (a)", type: "length", unit: "m", default: 1.496e11 }, // 1 UA
        { id: "ecc", nome: "Eccentricità (e)", type: "const", unit: "", default: 0.6 }, // Orbita ellittica evidente
        { id: "v_peri", nome: "Vel. Perielio", type: "velocity", unit: "m/s", default: 0, isResult: true },
        { id: "T_orb", nome: "Periodo (T)", type: "time", unit: "s", default: 0, isResult: true }
    ],
    calcola: (d, inc) => {
        const G = 6.674e-11;
        const add = (t, f) => `<div class="step-item"><div class="step-title">${t}</div>${f}</div>`;
        let res = 0, steps = "";

        // Distanza al perielio: r = a * (1 - e)
        const r_peri = d.a_semi * (1 - d.ecc);
        // Velocità al perielio (Formula Vis-Viva)
        const vP = Math.sqrt(G * d.M * (2/r_peri - 1/d.a_semi));
        // Periodo (Terza Legge di Keplero): T = 2*pi * sqrt(a^3 / GM)
        const period = 2 * Math.PI * Math.sqrt(Math.pow(d.a_semi, 3) / (G * d.M));

        if (inc === 'v_peri' || inc === 'T_orb') {
            res = (inc === 'v_peri') ? v_peri : period;
            steps += add("Distanza minima", `$$r_{p} = a(1-e) = ${r_peri.toExponential(2)} m$$`);
            steps += add("Velocità Perielio", `$$v_p = \\sqrt{GM(\\frac{2}{r_p}-\\frac{1}{a})} = \\mathbf{${vP.toFixed(0)} m/s}$$`);
            steps += add("Periodo Orbitale", `$$T = 2\\pi\\sqrt{\\frac{a^3}{GM}} = \\mathbf{${(period/86400).toFixed(1)} giorni}$$`);
        }

        return { 
            val: res, text: steps, 
            sim: { type: 'keplero', a: d.a_semi, e: d.ecc, T: period } 
        };
    }
},
// ---------------------------------------------------------
    // 20. CINEMATICA CIRCOLARE (ac Automatica)
    // ---------------------------------------------------------
    {
        id: "moto_circolare_cin",
        cat: "Cinematica",
        titolo: "Moto Circolare (Cinematica)",
        teoria: `
            <h3>Cinematica del Moto</h3>
            <p>Il moto è definito da velocità, raggio e periodo. L'accelerazione centripeta è una conseguenza geometrica sempre presente.</p>
            <div style="background:var(--input-bg); padding:10px; border-radius:8px; margin:10px 0;">
                $$T = \\frac{2\\pi r}{v} \\quad \\leftrightarrow \\quad v = \\frac{2\\pi r}{T}$$
            </div>`,
        variabili: [
            { id: "v", nome: "Velocità (v)", type: "velocity", unit: "m/s", default: 10 },
            { id: "r", nome: "Raggio (r)", type: "length", unit: "m", default: 5 },
            { id: "T", nome: "Periodo (T)", type: "time", unit: "s", default: 0, isResult: true }
            // ac RIMOSSA dalle variabili. Viene calcolata sempre.
        ],
        calcola: (d, inc) => {
            const add = (t, f) => `<div class="step-item"><div class="step-title">${t}</div>${f}</div>`;
            let res = 0, steps = "";
            
            // Variabili temporanee per il calcolo di ac
            let final_v = d.v;
            let final_r = d.r;

            // SCENARIO 1: Calcolo PERIODO (Input: v, r)
            if (inc === 'T') {
                res = (2 * Math.PI * d.r) / d.v;
                steps += add("Calcolo Periodo", `$$T = \\frac{2\\pi r}{v} = \\frac{6.28 \\cdot ${d.r}}{${d.v}} = \\mathbf{${res.toFixed(2)} s}$$`);
            }
            
            // SCENARIO 2: Calcolo VELOCITÀ (Input: T, r)
            else if (inc === 'v') {
                if (d.T <= 0) return { error: "Periodo non valido." };
                res = (2 * Math.PI * d.r) / d.T;
                final_v = res; // Aggiorno per ac
                steps += add("Formula Inversa", `$$v = \\frac{2\\pi r}{T} = \\mathbf{${res.toFixed(2)} m/s}$$`);
            }

            // SCENARIO 3: Calcolo RAGGIO (Input: T, v)
            else if (inc === 'r') {
                if (d.T <= 0) return { error: "Periodo non valido." };
                res = (d.v * d.T) / (2 * Math.PI);
                final_r = res; // Aggiorno per ac
                steps += add("Formula Inversa", `$$r = \\frac{v \\cdot T}{2\\pi} = \\mathbf{${res.toFixed(2)} m}$$`);
            }

            // --- CALCOLO AUTOMATICO ACCELERAZIONE ---
            // Questo blocco appare SEMPRE alla fine
            const calc_ac = (final_v ** 2) / final_r;
            steps += add("Analisi Accelerazione (Automatica)", 
                `Essendo un moto circolare, esiste sempre un'accelerazione centripeta:<br>` +
                `$$a_c = \\frac{v^2}{r} = \\frac{${final_v.toFixed(2)}^2}{${final_r.toFixed(2)}} = \\mathbf{${calc_ac.toFixed(2)} m/s^2}$$`
            );

            return { 
                val: res, 
                text: steps, 
                sim: { type: 'circolare_cin', r: final_r, v: final_v, ac: calc_ac } 
            };
        }
    },
// ---------------------------------------------------------
// 21. FORZA CENTRIPETA (Dinamica Pura)
// ---------------------------------------------------------
{
    id: "dinamica_centripeta",
    cat: "Dinamica",
    titolo: "Forza Centripeta",
    teoria: `
        <h3>Newton e le Curve</h3>
        <p>Per costringere una massa $m$ a curvare, serve una forza reale (tensione, attrito, gravità) diretta verso il centro:</p>
        <div style="background:var(--input-bg); padding:10px; border-radius:8px; margin:10px 0;">
            $$F_c = m \\cdot \\frac{v^2}{r}$$
        </div>
        <p>A parità di curva ($r$) e velocità ($v$), un camion richiede molta più forza di una moto per restare in strada.</p>`,
    variabili: [
        { id: "m", nome: "Massa (m)", type: "mass", unit: "kg", default: 1000 },
        { id: "v", nome: "Velocità (v)", type: "velocity", unit: "m/s", default: 20 },
        { id: "r", nome: "Raggio (r)", type: "length", unit: "m", default: 50 },
        { id: "Fc", nome: "Forza (Fc)", type: "force", unit: "N", default: 0, isResult: true }
    ],
    calcola: (d, inc) => {
        const add = (t, f) => `<div class="step-item"><div class="step-title">${t}</div>${f}</div>`;
        let res = 0, steps = "";

        // SCENARIO 1: Calcolo Forza (Input: m, v, r)
        if (inc === 'Fc') {
            res = d.m * (d.v ** 2) / d.r;
            steps += add("Calcolo", `$$F_c = ${d.m} \\cdot \\frac{${d.v}^2}{${d.r}} = \\mathbf{${res.toFixed(0)} N}$$`);
        }
        
        // SCENARIO 2: Calcolo Velocità Massima (Input: Fc, m, r)
        // Es: "Che velocità max posso fare se l'attrito tiene fino a 5000N?"
        else if (inc === 'v') {
            res = Math.sqrt((d.Fc * d.r) / d.m);
            steps += add("Formula Inversa", `$$v = \\sqrt{\\frac{F_c \\cdot r}{m}} = \\mathbf{${res.toFixed(2)} m/s}$$`);
        }

        // SCENARIO 3: Calcolo Massa (Input: Fc, v, r)
        else if (inc === 'm') {
            const ac = (d.v ** 2) / d.r;
            res = d.Fc / ac;
            steps += add("Formula Inversa", `$$m = \\frac{F_c \\cdot r}{v^2} = \\mathbf{${res.toFixed(2)} kg}$$`);
        }

        // SCENARIO 4: Calcolo Raggio (Input: Fc, m, v)
        else if (inc === 'r') {
            res = (d.m * (d.v ** 2)) / d.Fc;
            steps += add("Formula Inversa", `$$r = \\frac{m \\cdot v^2}{F_c} = \\mathbf{${res.toFixed(2)} m}$$`);
        }

        return { 
            val: res, text: steps, 
            sim: { type: 'circolare_din', m: (inc==='m'?res:d.m), v: (inc==='v'?res:d.v), r: (inc==='r'?res:d.r), Fc: (inc==='Fc'?res:d.Fc) } 
        };
    }
},
// ---------------------------------------------------------
    // 22. LA LEVA (Statica e Momenti)
    // ---------------------------------------------------------
    {
        id: "leva",
        cat: "Dinamica", 
        titolo: "Equilibrio della Leva",
        teoria: `
            <h3>Equilibrio Rotazionale</h3>
            <p>Affinché una leva sia in equilibrio orizzontale, il momento della forza a sinistra deve eguagliare quello a destra.</p>
            <div style="background:var(--input-bg); padding:10px; border-radius:8px; margin:10px 0;">
                $$F_1 \\cdot b_1 = F_2 \\cdot b_2$$
            </div>
            <p>Ricorda: Una forza peso $F$ corrisponde a una massa $m = F/g$ (con $g=9.81 m/s^2$).</p>`,
        variabili: [
            { id: "F1", nome: "Forza 1 (F1)", type: "force", unit: "N", default: 100 },
            { id: "b1", nome: "Braccio 1 (b1)", type: "length", unit: "m", default: 2 },
            { id: "b2", nome: "Braccio 2 (b2)", type: "length", unit: "m", default: 1 },
            { id: "F2", nome: "Forza 2 (F2)", type: "force", unit: "N", default: 0, isResult: true }
        ],
        calcola: (d, inc) => {
            const g = 9.81;
            const add = (t, f) => `<div class="step-item"><div class="step-title">${t}</div>${f}</div>`;
            let res = 0, steps = "";

            // CASO 1: Calcolo F2 (Input: F1, b1, b2)
            if (inc === 'F2') {
                if(d.b2 <= 0) return { error: "Braccio b2 nullo o negativo." };
                res = (d.F1 * d.b1) / d.b2;
                
                // Calcolo massa equivalente
                const mass = res / g;

                steps += add("Momento Sinistro", `$$M_1 = F_1 \\cdot b_1 = ${d.F1} \\cdot ${d.b1} = ${d.F1 * d.b1} Nm$$`);
                steps += add("Equilibrio (Forza)", `$$F_2 = \\frac{M_1}{b_2} = \\frac{${d.F1 * d.b1}}{${d.b2}} = \\mathbf{${res.toFixed(2)} N}$$`);
                // Step aggiuntivo per la massa
                steps += add("Massa Equivalente", `$$m_2 = \\frac{F_2}{g} = \\frac{${res.toFixed(2)}}{9.81} = \\mathbf{${mass.toFixed(2)} kg}$$`);
            }

            // CASO 2: Calcolo b2 (Input: F1, b1, F2)
            else if (inc === 'b2') {
                if(d.F2 <= 0) return { error: "Forza F2 nulla o negativa." };
                res = (d.F1 * d.b1) / d.F2;
                steps += add("Momento Sinistro", `$$M_1 = F_1 \\cdot b_1 = ${d.F1 * d.b1} Nm$$`);
                steps += add("Equilibrio (Braccio)", `$$b_2 = \\frac{M_1}{F_2} = \\mathbf{${res.toFixed(2)} m}$$`);
            }

            // CASO 3: Calcolo F1 (Input: F2, b2, b1)
            else if (inc === 'F1') {
                if(d.b1 <= 0) return { error: "Braccio b1 nullo." };
                res = (d.F2 * d.b2) / d.b1;
                
                // Calcolo massa equivalente
                const mass = res / g;

                steps += add("Momento Destro", `$$M_2 = F_2 \\cdot b_2 = ${d.F2 * d.b2} Nm$$`);
                steps += add("Equilibrio (Forza)", `$$F_1 = \\frac{M_2}{b_1} = \\mathbf{${res.toFixed(2)} N}$$`);
                // Step aggiuntivo per la massa
                steps += add("Massa Equivalente", `$$m_1 = \\frac{F_1}{g} = \\frac{${res.toFixed(2)}}{9.81} = \\mathbf{${mass.toFixed(2)} kg}$$`);
            }
            
            // CASO 4: Calcolo b1 (Input: F2, b2, F1)
            else if (inc === 'b1') {
                if(d.F1 <= 0) return { error: "Forza F1 nulla." };
                res = (d.F2 * d.b2) / d.F1;
                steps += add("Momento Destro", `$$M_2 = F_2 \\cdot b_2 = ${d.F2 * d.b2} Nm$$`);
                steps += add("Equilibrio (Braccio)", `$$b_1 = \\frac{M_2}{F_1} = \\mathbf{${res.toFixed(2)} m}$$`);
            }

            return { 
                val: res, 
                text: steps, 
                sim: { 
                    type: 'leva', 
                    F1: (inc==='F1'?res:d.F1), 
                    b1: (inc==='b1'?res:d.b1), 
                    F2: (inc==='F2'?res:d.F2), 
                    b2: (inc==='b2'?res:d.b2) 
                } 
            };
        }
    },
    // ---------------------------------------------------------
    // 23. CALORIMETRIA (Legge Fondamentale)
    // ---------------------------------------------------------
    {
        id: "calorimetria",
        cat: "Termodinamica",
        titolo: "Legge della Calorimetria",
        teoria: `
            <h3>Calore e Temperatura</h3>
            <p>L'energia necessaria per aumentare la temperatura di un corpo dipende dalla sua massa e dal materiale (calore specifico $c$).</p>
            <div style="background:var(--input-bg); padding:10px; border-radius:8px; margin:10px 0;">
                $$Q = c \\cdot m \\cdot \\Delta T$$
            </div>
            <p>Dove $Q$ è il calore (Joule), $c$ è il calore specifico ($J/kg\\cdot K$) e $\\Delta T$ è il salto termico.</p>`,
        variabili: [
            { id: "m", nome: "Massa (m)", type: "mass", unit: "kg", default: 1 },
            { id: "c", nome: "Calore Spec. (c)", type: "quantity", unit: "J/kgK", default: 4186 }, // Acqua
            { id: "dT", nome: "Delta T (ΔT)", type: "temp", unit: "°C", default: 20 },
            { id: "Q", nome: "Calore (Q)", type: "energy", unit: "J", default: 0, isResult: true }
        ],
        calcola: (d, inc) => {
            const add = (t, f) => `<div class="step-item"><div class="step-title">${t}</div>${f}</div>`;
            let res = 0, steps = "";

            // SCENARIO 1: Calcolo CALORE (Input: m, c, dT)
            if (inc === 'Q') {
                res = d.c * d.m * d.dT;
                steps += add("Sostituzione", `$$Q = ${d.c} \\cdot ${d.m} \\cdot ${d.dT} = \\mathbf{${res.toFixed(0)} J}$$`);
                steps += `<div class="result-highlight" style="color:gray;">(${(res/4184).toFixed(2)} kcal)</div>`;
            }

            // SCENARIO 2: Calcolo MASSA (Input: Q, c, dT)
            else if (inc === 'm') {
                if (d.c * d.dT === 0) return { error: "Impossibile dividere per zero." };
                res = d.Q / (d.c * d.dT);
                steps += add("Formula Inversa", `$$m = \\frac{Q}{c \\cdot \\Delta T} = \\frac{${d.Q}}{${d.c} \\cdot ${d.dT}} = \\mathbf{${res.toFixed(2)} kg}$$`);
            }

            // SCENARIO 3: Calcolo DELTA T (Input: Q, m, c)
            else if (inc === 'dT') {
                if (d.m * d.c === 0) return { error: "Massa o calore specifico nulli." };
                res = d.Q / (d.m * d.c);
                steps += add("Formula Inversa", `$$\\Delta T = \\frac{Q}{m \\cdot c} = \\mathbf{${res.toFixed(2)} °C}$$`);
            }

            // SCENARIO 4: Calcolo CALORE SPECIFICO (Input: Q, m, dT)
            else if (inc === 'c') {
                if (d.m * d.dT === 0) return { error: "Massa o Delta T nulli." };
                res = d.Q / (d.m * d.dT);
                steps += add("Formula Inversa", `$$c = \\frac{Q}{m \\cdot \\Delta T} = \\mathbf{${res.toFixed(0)} J/kgK}$$`);
            }

            return { 
                val: res, 
                text: steps, 
                sim: { type: 'calorimetria', m: (inc==='m'?res:d.m), c: (inc==='c'?res:d.c), dT: (inc==='dT'?res:d.dT), Q: (inc==='Q'?res:d.Q) } 
            };
        }
    },
   // ---------------------------------------------------------
    // 24. EQUAZIONE DI CONTINUITÀ (Fluidi)
    // ---------------------------------------------------------
    {
        id: "continuita",
        cat: "Fluidi",
        titolo: "Equazione di Continuità",
        teoria: `
            <h3>Portata Costante</h3>
            <p>In un tubo senza perdite, la quantità di fluido che entra deve essere uguale a quella che esce.</p>
            <div style="background:var(--input-bg); padding:10px; border-radius:8px; margin:10px 0;">
                $$A_1 \\cdot v_1 = A_2 \\cdot v_2$$
            </div>
            <p>Se la sezione si restringe ($A_2 < A_1$), la velocità deve aumentare per mantenere costante la portata.</p>`,
        variabili: [
            { id: "v1", nome: "Velocità In (v1)", type: "velocity", unit: "m/s", default: 2 },
            { id: "d1", nome: "Diametro 1 (d1)", type: "length", unit: "m", default: 0.5 },
            { id: "d2", nome: "Diametro 2 (d2)", type: "length", unit: "m", default: 0.25 },
            // v2 è l'unico risultato
            { id: "v2", nome: "Velocità Out (v2)", type: "velocity", unit: "m/s", default: 0, isResult: true }
        ],
        calcola: (d, inc) => {
            const add = (t, f) => `<div class="step-item"><div class="step-title">${t}</div>${f}</div>`;
            let steps = "";

            // Calcolo Aree
            const A1 = Math.PI * (d.d1 / 2) ** 2;
            const A2 = Math.PI * (d.d2 / 2) ** 2;

            // Continuità: v1 * A1 = v2 * A2
            // v2 = v1 * (A1 / A2)
            const res = d.v1 * (A1 / A2);
            
            // Calcolo Portata (Q) come info extra
            const Q = A1 * d.v1; 

            steps += add("1. Calcolo Aree", `$$A_1 = \\pi (\\frac{d_1}{2})^2 = ${A1.toFixed(3)} m^2$$ $$A_2 = \\pi (\\frac{d_2}{2})^2 = ${A2.toFixed(3)} m^2$$`);
            steps += add("2. Conservazione Portata", `Il rapporto delle aree è $A_1/A_2 = ${(A1/A2).toFixed(2)}$. Il fluido accelera di questo fattore.`);
            steps += add("3. Calcolo Velocità", `$$v_2 = v_1 \\cdot \\frac{A_1}{A_2} = ${d.v1} \\cdot ${(A1/A2).toFixed(2)} = \\mathbf{${res.toFixed(2)} m/s}$$`);
            
            // Info extra
            steps += `<div class="result-highlight" style="color:gray;">Portata Q = ${Q.toFixed(3)} m³/s</div>`;

            return { 
                val: res, 
                text: steps, 
                sim: { type: 'continuita', v1: d.v1, v2: res, d1: d.d1, d2: d.d2 } 
            };
        }
    },
// ---------------------------------------------------------
    // 25. FORZA DI LORENTZ (Focus su r = mv/qB)
    // ---------------------------------------------------------
    {
        id: "lorentz",
        cat: "Elettromagnetismo",
        titolo: "Forza di Lorentz (Moto Circolare)",
        teoria: `
            <h3>Moto di una Carica in Campo Magnetico</h3>
            <p>Una carica $q$ che entra con velocità $v$ in un campo magnetico perpendicolare $B$ subisce una forza centripeta che la fa curvare.</p>
            <div style="background:var(--input-bg); padding:10px; border-radius:8px; margin:10px 0;">
                $$r = \frac{m \cdot v}{|q| \cdot B}$$
            </div>
            <p>Il raggio della traiettoria $r$ dipende direttamente dalla massa e velocità, e inversamente dalla carica e dal campo.</p>`,
        variabili: [
            // Tutte le 5 variabili sono accessibili. Una sarà il risultato, le altre 4 input.
            { id: "m", nome: "Massa (m)", type: "mass", unit: "mg", default: 10 }, 
            { id: "v", nome: "Velocità (v)", type: "velocity", unit: "m/s", default: 20 },
            { id: "q", nome: "Carica (q)", type: "charge", unit: "µC", default: 5 }, 
            { id: "B", nome: "Campo Mag. (B)", type: "magnetic_field", unit: "T", default: 0.5 },
            { id: "r", nome: "Raggio (r)", type: "length", unit: "m", default: 0, isResult: true }
        ],
        calcola: (d, inc) => {
            const add = (t, f) => `<div class="step-item"><div class="step-title">${t}</div>${f}</div>`;
            let res = 0, steps = "";

            // Conversioni SI
            const m_kg = d.m * 1e-6; // mg -> kg
            const q_C = d.q * 1e-6;  // µC -> C
            const abs_q = Math.abs(q_C);

            // SCENARIO 1: Calcolo RAGGIO (Input: m, v, q, B)
            if (inc === 'r') {
                if (d.B === 0 || abs_q === 0) return { error: "Campo o carica nulli: moto rettilineo." };
                res = (m_kg * d.v) / (abs_q * d.B);
                
                steps += add("Sostituzione", `$$r = \\frac{m \\cdot v}{|q| \\cdot B} = \\frac{${m_kg.toExponential(1)} \\cdot ${d.v}}{${abs_q.toExponential(1)} \\cdot ${d.B}}$$`);
                steps += add("Risultato", `$$r = \\mathbf{${res.toFixed(3)} m}$$`);
            }
            
            // SCENARIO 2: Calcolo CAMPO B (Input: m, v, q, r)
            else if (inc === 'B') {
                if (d.r <= 0) return { error: "Raggio non valido." };
                res = (m_kg * d.v) / (abs_q * d.r);
                
                steps += add("Formula Inversa", `$$B = \\frac{m \\cdot v}{|q| \\cdot r} = \\frac{${m_kg.toExponential(1)} \\cdot ${d.v}}{${abs_q.toExponential(1)} \\cdot ${d.r}}$$`);
                steps += add("Risultato", `$$B = \\mathbf{${res.toFixed(3)} T}$$`);
            }
            
            // SCENARIO 3: Calcolo VELOCITÀ (Input: m, q, B, r)
            else if (inc === 'v') {
                res = (abs_q * d.B * d.r) / m_kg;
                steps += add("Formula Inversa", `$$v = \\frac{|q| \\cdot B \\cdot r}{m} = \\mathbf{${res.toFixed(2)} m/s}$$`);
            }

            // SCENARIO 4: Calcolo MASSA (Input: v, q, B, r)
            else if (inc === 'm') {
                const m_res_kg = (abs_q * d.B * d.r) / d.v;
                res = m_res_kg * 1e6; // Converti in mg
                steps += add("Formula Inversa", `$$m = \\frac{|q| \\cdot B \\cdot r}{v} = ${m_res_kg.toExponential(2)} kg$$`);
                steps += add("Conversione", `$$m = \\mathbf{${res.toFixed(2)} mg}$$`);
            }

            // SCENARIO 5: Calcolo CARICA (Input: m, v, B, r)
            else if (inc === 'q') {
                const q_res_C = (m_kg * d.v) / (d.B * d.r);
                res = q_res_C * 1e6; // Converti in µC
                steps += add("Formula Inversa", `$$|q| = \\frac{m \\cdot v}{B \\cdot r} = ${q_res_C.toExponential(2)} C$$`);
                steps += add("Conversione", `$$|q| = \\mathbf{${res.toFixed(2)} \\mu C}$$`);
            }

            return { 
                val: res, 
                text: steps, 
                sim: { type: 'lorentz', m: (inc==='m'?res:d.m), q: (inc==='q'?res:d.q), v: (inc==='v'?res:d.v), B: (inc==='B'?res:d.B), r: (inc==='r'?res:d.r) } 
            };
        }
    },
    // ---------------------------------------------------------
    // 26. REGOLA DEL PARALLELOGRAMMA (Somma Vettoriale)
    // ---------------------------------------------------------
    {
        id: "vettori_somma",
        cat: "Grandezze e Vettori",
        titolo: "Regola del Parallelogramma",
        teoria: `
            <h3>Somma di Vettori</h3>
            <p>La somma di due vettori $\\vec{v}_1$ e $\\vec{v}_2$ con angolo $\\theta$ tra loro è la diagonale del parallelogramma formato dai due.</p>
            <div style="background:var(--input-bg); padding:10px; border-radius:8px; margin:10px 0;">
                $$R = \\sqrt{v_1^2 + v_2^2 + 2 v_1 v_2 \\cos(\\theta)}$$
            </div>
            <p>Il modulo della risultante dipende fortemente dall'angolo: massimo a $0°$ (somma), minimo a $180°$ (differenza).</p>`,
        variabili: [
            { id: "v1", nome: "Vettore 1", type: "number", unit: "", default: 10 },
            { id: "v2", nome: "Vettore 2", type: "number", unit: "", default: 10 },
            { id: "ang", nome: "Angolo (θ)", type: "angle", unit: "°", default: 60 },
            { id: "R", nome: "Risultante (R)", type: "number", unit: "", default: 0, isResult: true }
        ],
        calcola: (d, inc) => {
            const add = (t, f) => `<div class="step-item"><div class="step-title">${t}</div>${f}</div>`;
            const deg2rad = Math.PI / 180;
            const rad2deg = 180 / Math.PI;
            let res = 0, steps = "";

            // SCENARIO 1: Calcolo RISULTANTE (Input: v1, v2, ang)
            if (inc === 'R') {
                const cosTheta = Math.cos(d.ang * deg2rad);
                const sumSq = d.v1**2 + d.v2**2 + 2 * d.v1 * d.v2 * cosTheta;
                res = Math.sqrt(sumSq);
                
                steps += add("Teorema del Coseno", `$$R = \\sqrt{v_1^2 + v_2^2 + 2 v_1 v_2 \\cos(\\theta)}$$`);
                steps += add("Sostituzione", `$$R = \\sqrt{${d.v1}^2 + ${d.v2}^2 + 2 \\cdot ${d.v1} \\cdot ${d.v2} \\cdot ${cosTheta.toFixed(2)}}$$`);
                steps += add("Risultato", `$$R = \\mathbf{${res.toFixed(2)}}$$`);
            }

            // SCENARIO 2: Calcolo ANGOLO (Input: v1, v2, R)
            else if (inc === 'ang') {
                // R^2 = A^2 + B^2 + 2AB cos(theta) -> cos(theta) = (R^2 - A^2 - B^2) / (2AB)
                const num = d.R**2 - d.v1**2 - d.v2**2;
                const den = 2 * d.v1 * d.v2;
                if (den === 0) return { error: "Vettori nulli." };
                
                const cosVal = num / den;
                if (cosVal < -1 || cosVal > 1) return { error: "Risultante impossibile (Troppo grande o piccola)." }; // Triangolo impossibile
                
                const angRad = Math.acos(cosVal);
                res = angRad * rad2deg;
                
                steps += add("Formula Inversa", `$$\\cos(\\theta) = \\frac{R^2 - v_1^2 - v_2^2}{2 v_1 v_2} = ${cosVal.toFixed(3)}$$`);
                steps += add("Risultato", `$$\\theta = \\arccos(${cosVal.toFixed(3)}) = \\mathbf{${res.toFixed(1)}°}$$`);
            }

            // SCENARIO 3: Calcolo VETTORE 1 (Input: R, v2, ang)
            // Equazione di secondo grado: v1^2 + (2 v2 cos) v1 + (v2^2 - R^2) = 0
            else if (inc === 'v1') {
                const cosTheta = Math.cos(d.ang * deg2rad);
                const a = 1;
                const b = 2 * d.v2 * cosTheta;
                const c = d.v2**2 - d.R**2;
                
                const delta = b*b - 4*a*c;
                if (delta < 0) return { error: "Nessuna soluzione reale." };
                
                // Prendiamo la soluzione positiva (modulo)
                const sol1 = (-b + Math.sqrt(delta)) / (2*a);
                const sol2 = (-b - Math.sqrt(delta)) / (2*a);
                
                if (sol1 < 0 && sol2 < 0) return { error: "Nessuna soluzione positiva." };
                res = (sol1 >= 0) ? sol1 : sol2;
                
                steps += add("Eq. Secondo Grado", `Risolvo per $v_1$: $v_1^2 + (${b.toFixed(2)})v_1 + (${c.toFixed(2)}) = 0$`);
                steps += add("Risultato", `$$v_1 = \\mathbf{${res.toFixed(2)}}$$`);
            }
            // Simmetrico per v2, ma l'interfaccia usa lo stesso calcolo

            return { 
                val: res, 
                text: steps, 
                sim: { type: 'parallelogramma', v1: (inc==='v1'?res:d.v1), v2: d.v2, ang: (inc==='ang'?res:d.ang), R: (inc==='R'?res:d.R) } 
            };
        }
    },
    // ---------------------------------------------------------
    // 27. RELATIVITÀ (Dilatazione Temporale)
    // ---------------------------------------------------------
    {
        id: "relativita",
        cat: "Fisica Moderna",
        titolo: "Dilatazione Temporale",
        teoria: `
            <h3>Il Tempo è Relativo</h3>
            <p>Secondo la Relatività di Einstein, un orologio in movimento batte il tempo più lentamente rispetto a uno stazionario.</p>
            <div style="background:var(--input-bg); padding:10px; border-radius:8px; margin:10px 0;">
                $$\\Delta t = \\frac{\\Delta t_0}{\\sqrt{1 - \\frac{v^2}{c^2}}} = \\gamma \\cdot \\Delta t_0$$
            </div>
            <p>Dove $\\Delta t_0$ è il tempo proprio (misurato sull'astronave) e $c$ è la velocità della luce.</p>`,
        variabili: [
            { id: "t0", nome: "Tempo Proprio (t0)", type: "time", unit: "s", default: 10 }, // Tempo sull'astronave
            { id: "v_perc", nome: "Velocità (% di c)", type: "number", unit: "%", default: 80 }, // Es: 80% della luce
            // t (Tempo osservatore/Terra) è il risultato
            { id: "t", nome: "Tempo Terra (t)", type: "time", unit: "s", default: 0, isResult: true },
            { id: "gamma", nome: "Fattore Lorentz (γ)", type: "number", unit: "", default: 0, isResult: true }
        ],
        calcola: (d, inc) => {
            const add = (t, f) => `<div class="step-item"><div class="step-title">${t}</div>${f}</div>`;
            let res = 0, steps = "";
            
            // v in frazione di c (es 0.8)
            const beta = d.v_perc / 100;
            
            // Controllo limiti fisici
            if (beta >= 1) return { error: "La velocità deve essere inferiore a c (100%)." };
            if (beta < 0) return { error: "Velocità negativa non gestita qui." };

            // Calcolo Fattore di Lorentz (Gamma)
            // gamma = 1 / sqrt(1 - beta^2)
            const gamma = 1 / Math.sqrt(1 - beta**2);

            // SCENARIO 1: Calcolo TEMPO TERRA (Input: t0, v)
            if (inc === 't' || inc === 'gamma') {
                res = d.t0 * gamma;
                
                steps += add("1. Fattore di Lorentz", `$$\\gamma = \\frac{1}{\\sqrt{1 - 0.${d.v_perc}^2}} = \\mathbf{${gamma.toFixed(3)}}$$`);
                steps += add("2. Dilatazione", `$$\\Delta t = \\gamma \\cdot \\Delta t_0 = ${gamma.toFixed(3)} \\cdot ${d.t0} = \\mathbf{${res.toFixed(2)} s}$$`);
                steps += `<div class="result-highlight" style="color:gray;">Mentre sull'astronave passano ${d.t0}s, sulla Terra ne passano ${res.toFixed(2)}s.</div>`;
            }
            
            // SCENARIO 2: Calcolo TEMPO PROPRIO (Input: t, v)
            else if (inc === 't0') {
                if(d.t <= 0) return { error: "Tempo nullo." };
                res = d.t / gamma;
                
                steps += add("1. Fattore di Lorentz", `$$\\gamma = ${gamma.toFixed(3)}$$`);
                steps += add("2. Contrazione Tempo", `$$\\Delta t_0 = \\frac{\\Delta t}{\\gamma} = \\mathbf{${res.toFixed(2)} s}$$`);
            }
            
            // SCENARIO 3: Calcolo VELOCITÀ (Input: t, t0)
            else if (inc === 'v_perc') {
                if(d.t < d.t0) return { error: "Il tempo dilatato (t) deve essere > t0." };
                // t = t0 / sqrt(1 - v^2/c^2)  ->  sqrt(...) = t0/t  ->  1 - v^2/c^2 = (t0/t)^2
                // v^2/c^2 = 1 - (t0/t)^2  -> v/c = sqrt(1 - (t0/t)^2)
                const ratio = d.t0 / d.t;
                const betaCalc = Math.sqrt(1 - ratio**2);
                res = betaCalc * 100;
                
                steps += add("Formula Inversa", `$$v = c \\cdot \\sqrt{1 - (\\frac{t_0}{t})^2} = \\mathbf{${res.toFixed(2)} \\% c}$$`);
            }

            return { 
                val: (inc === 'gamma' ? gamma : res), 
                text: steps, 
                sim: { type: 'relativita', t0: (inc==='t0'?res:d.t0), t: (inc==='t'?res:d.t), v_perc: (inc==='v_perc'?res:d.v_perc), gamma: gamma } 
            };
        }
    },

   

    
];

/* =========================================
   3. INIT & CORE LOGIC
   ========================================= */

function initUI() {
    // Gestione Schermata Iniziale (Landing Page)
    const btnStart = document.getElementById('btn-start-app');
    if(btnStart) {
        btnStart.onclick = () => {
            document.getElementById('landing-screen').classList.add('hidden');
        };
    }

    // GENERAZIONE MENU LATERALE
    const container = document.getElementById('menu-container');
    container.innerHTML = ''; 

    // --- BLOCCO JS DEFINITIVO PER MENU FLUIDO ---
    CATEGORIE_ORDINATE.forEach(cat => {
        const catHeader = document.createElement('div');
        catHeader.className = 'category-header';
        
        const problemiDellaCategoria = DATABASE.filter(p => p.cat === cat);
        const isEmpty = (cat !== "Strumenti" && problemiDellaCategoria.length === 0);
        const style = isEmpty ? 'opacity: 0.5; pointer-events: none;' : '';

        catHeader.innerHTML = `
            <span style="${style}">${cat}</span>
            <span class="material-icons-round arrow" style="${style}">expand_more</span>
        `;
        
        // ,. Creiamo il contenitore esterno (la griglia)
        const submenu = document.createElement('div');
        submenu.className = 'submenu';

        // 2. Creiamo il wrapper INTERNO (per l'animazione)
        const submenuInner = document.createElement('div');
        submenuInner.className = 'submenu-inner';
        submenu.appendChild(submenuInner); // Mettiamo l'interno nell'esterno

        // 3. Riempiamo il wrapper INTERNO
        // 3. Riempiamo il wrapper INTERNO
        // SOSTITUISCI IL BLOCCO if (cat === "Strumenti") CON QUESTO:
        if (cat === "Strumenti") {
            // 1. Link Costanti
            const itemCostanti = document.createElement('div');
            itemCostanti.className = 'menu-item';
            itemCostanti.innerHTML = `<span class="material-icons-round" style="font-size:16px; margin-right:8px;">functions</span> Costanti`;
            
            itemCostanti.onclick = () => {
                // Gestione Grafica Menu
                if(window.innerWidth < 950) document.querySelector('.sidebar').classList.remove('active');
                document.querySelectorAll('.menu-item').forEach(el => el.classList.remove('active'));
                itemCostanti.classList.add('active');
                
                // Azione Reale
                if(typeof loadTool === 'function') {
                    loadTool('constants'); 
                } else {
                    console.error("ERRORE: La funzione loadTool non esiste!");
                }
            };
            submenuInner.appendChild(itemCostanti);

            // 2. Link Convertitore
            const itemConv = document.createElement('div');
            itemConv.className = 'menu-item';
            itemConv.innerHTML = `<span class="material-icons-round" style="font-size:16px; margin-right:8px;">sync_alt</span> Convertitore`;
            
            itemConv.onclick = () => {
                // Gestione Grafica Menu
                if(window.innerWidth < 950) document.querySelector('.sidebar').classList.remove('active');
                document.querySelectorAll('.menu-item').forEach(el => el.classList.remove('active'));
                itemConv.classList.add('active');
                
                // Azione Reale
                if(typeof loadTool === 'function') {
                    loadTool('converter');
                } else {
                    console.error("ERRORE: La funzione loadTool non esiste!");
                }
            };
            submenuInner.appendChild(itemConv);



        } else {
            if (isEmpty) {
                const emptyItem = document.createElement('div');
                emptyItem.className = 'menu-item';
                emptyItem.innerText = "Presto in arrivo...";
                emptyItem.style.fontStyle = 'italic'; 
                emptyItem.style.opacity = '0.7';
                submenuInner.appendChild(emptyItem);
            } else {
                problemiDellaCategoria.forEach(prob => {
                    const item = document.createElement('div');
                    item.className = 'menu-item';
                    item.innerText = prob.titolo;
                    item.onclick = () => {
                        document.querySelectorAll('.menu-item').forEach(el => el.classList.remove('active'));
                        item.classList.add('active');
                        loadProblem(prob);
                        if(window.innerWidth < 950) document.querySelector('.sidebar').classList.remove('active');
                    };
                    submenuInner.appendChild(item); // Sempre su submenuInner
                });
            }
        }

        // 4. Logica Click (Identica a prima)
        catHeader.onclick = () => {
            if (isEmpty) return;
            const isAlreadyOpen = submenu.classList.contains('open');
            document.querySelectorAll('.submenu').forEach(el => el.classList.remove('open'));
            document.querySelectorAll('.category-header').forEach(el => el.classList.remove('open'));

            if (!isAlreadyOpen) {
                submenu.classList.add('open');
                catHeader.classList.add('open');
            }
        };

        container.appendChild(catHeader);
        container.appendChild(submenu);
    });

    // Event Listeners dei bottoni globali
    document.getElementById('menu-toggle').onclick = () => document.querySelector('.sidebar').classList.toggle('active');
    document.getElementById('btn-theme').onclick = THEME.toggle;
    document.getElementById('btn-export').onclick = exportPDF;
    document.getElementById('btn-share').onclick = copyShareLink;
    
    document.getElementById('btn-calculate').onclick = calculate;
    document.getElementById('btn-play').onclick = play; 
    document.getElementById('btn-pause').onclick = pause; 
    document.getElementById('btn-reset').onclick = reset;
    document.getElementById('btn-toggle-charts').onclick = toggleCharts;

    // Modal Teoria
    const m = document.getElementById('theory-modal');
    document.getElementById('btn-open-theory').onclick = () => { m.classList.add('open'); if(window.MathJax)MathJax.typesetPromise([m]); };
    document.getElementById('btn-close-theory').onclick = () => m.classList.remove('open');
    m.onclick = (e) => { if(e.target===m) m.classList.remove('open'); };
}

function loadProblem(p) {
    // 1. RESET TOTALE
    pause();
    App.problem = p; 
    App.simData = null; 
    App.ghostData = null; 
    App.currentTime = 0;
    
    // 2. UI Setup
    document.getElementById('problem-interface').style.display = 'flex';
    document.getElementById('problem-interface').className = 'interface-grid';
    document.getElementById('problem-title').innerText = p.titolo; 
    document.getElementById('modal-body').innerHTML = p.teoria;
    
    // 3. Genera Input
    const c = document.getElementById('input-container');
    c.innerHTML = `<div class="input-group"><label>Cosa calcolare?</label><div class="input-row"><select id="select-incognita" style="flex:1" onchange="refreshInputs()">${p.variabili.map(v => `<option value="${v.id}" ${v.isResult?'selected':''}>${v.nome}</option>`).join('')}</select></div></div><div id="fields"></div>`;
    
    refreshInputs(); 
    
    // 4. FIX AVVIO: Ritardo strategico
    // Aspettiamo 50ms per essere sicuri che il DOM sia "dipinto" e le dimensioni del canvas siano calcolate
    setTimeout(() => {
        calculate(); 
        // Forziamo un primo render immediato per evitare il flash bianco
        renderSim(); 
    }, 50);
}

function refreshInputs() {
    const inc = document.getElementById('select-incognita').value;
    const div = document.getElementById('fields'); div.innerHTML = '';
    
    App.problem.variabili.forEach(v => {
        if(v.id !== inc) {
            let uSel = "";
            if(CONVERTERS[v.type]) {
                uSel = `<select id="unit_${v.id}">${Object.keys(CONVERTERS[v.type]).map(u=>`<option value="${u}" ${u===v.unit?'selected':''}>${u}</option>`).join('')}</select>`;
            } else {
                uSel = `<span style="padding:10px; background:var(--border); font-size:0.8rem; font-weight:600; display:flex; align-items:center;">${v.unit}</span>`;
            }
            div.innerHTML += `<div class="input-group"><label>${v.nome}</label><div class="input-row"><input type="number" id="inp_${v.id}" value="${v.default}">${uSel}</div></div>`;
        }
    });
}

function calculate() {
    const inc = document.getElementById('select-incognita').value;
    const inputs = {};
    
    // Raccoglie e converte
    App.problem.variabili.forEach(v => {
        if(v.id !== inc) {
            let val = parseFloat(document.getElementById(`inp_${v.id}`).value);
            // Se l'input è vuoto o non valido, lo trattiamo come NaN
            if(isNaN(val) && document.getElementById(`inp_${v.id}`).value !== "") val = NaN;
            // (Opzionale: potremmo mettere 0 di default, ma NaN aiuta a trovare errori)
            
            if(CONVERTERS[v.type]) {
                const u = document.getElementById(`unit_${v.id}`).value;
                val = val * CONVERTERS[v.type][u]; 
            }
            inputs[v.id] = val;
        }
    });

    const res = App.problem.calcola(inputs, inc); 
    
    // --- GESTIONE ERRORI DIDATTICA (Niente più Alert!) ---
    if(res.error) { 
        // 1. Scrivi "Errore" nel risultato
        document.getElementById('result-display').innerText = "Attenzione";
        document.getElementById('result-display').style.color = "#ef4444"; // Rosso

        // 2. Mostra il box esplicativo nei passaggi
        const steps = document.getElementById('steps-container'); 
        steps.innerHTML = `
            <div class="step-item" style="background: #fef2f2; border-left: 4px solid #ef4444; padding: 15px; border-radius: 4px;">
                <div style="display:flex; align-items:center; gap:8px; color:#b91c1c; font-weight:700; margin-bottom:5px;">
                    <span class="material-icons-round">error_outline</span>
                    Impossibile Calcolare
                </div>
                <p style="color:#7f1d1d; font-size:0.95rem; line-height:1.5;">
                    ${res.error}
                </p>
            </div>
        `;
        
        // 3. Ferma la simulazione per evitare glitch grafici
        App.simData = null;
        renderSim();
        return; 
    }
    
    // --- SE TUTTO VA BENE ---
    document.getElementById('result-display').style.color = "var(--success-text)"; // Ripristina verde
    
    // LOGICA GHOST
    const ghostCheck = document.getElementById('ghost-check');
    if(App.simData && ghostCheck && ghostCheck.checked) {
        App.ghostData = { ...App.simData };
    } else {
        App.ghostData = null;
    }

    App.simData = res.sim; 
    App.maxTime = res.sim.duration;
    
    // UI Output
    document.getElementById('result-display').innerText = res.val.toFixed(2) + " " + App.problem.variabili.find(v=>v.id===inc).unit;
    const steps = document.getElementById('steps-container'); steps.innerHTML = res.text;
    if(window.MathJax) MathJax.typesetPromise([steps]);
    
    updateURLState();
    if(document.getElementById('charts-wrapper').style.display !== 'none') drawAllCharts();
    reset();
}


/* =========================================
   4. ANIMATION ENGINE
   ========================================= */
function play(){App.isPlaying=true;App.lastFrame=performance.now();document.getElementById('btn-play').style.display='none';document.getElementById('btn-pause').style.display='flex';}
function pause(){App.isPlaying=false;document.getElementById('btn-play').style.display='flex';document.getElementById('btn-pause').style.display='none';}
function reset(){pause();App.currentTime=0;renderSim();}

function loop(t) {
    if(App.isPlaying){ 
        const dt=(t-App.lastFrame)/1000; App.lastFrame=t; 
        if(dt<0.1){ App.currentTime+=dt; if(App.currentTime>=App.maxTime){App.currentTime=App.maxTime;pause();} }
    }else{App.lastFrame=t;}
    
    try {
        renderSim(); 
    } catch(e) { console.log(e); }
    
    requestAnimationFrame(loop);
}

function renderSim() {
    const cvs = document.getElementById('simulationCanvas'); 
    if(!cvs) return;
    const p = cvs.parentElement; const dpr = window.devicePixelRatio || 1;
    
    if(cvs.width !== p.offsetWidth * dpr) { cvs.width = p.offsetWidth * dpr; cvs.height = p.offsetHeight * dpr; }
    const ctx = cvs.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); const w = cvs.width/dpr, h = cvs.height/dpr;

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    ctx.fillStyle = isDark ? '#0f172a' : '#ffffff'; ctx.fillRect(0,0,w,h);
    document.getElementById('time-display').innerText = App.currentTime.toFixed(2)+"s";

    if(!App.simData) return;

    // Disegna GHOST (Se esiste e se è dello stesso tipo del corrente)
    if(App.ghostData && App.ghostData.type === App.simData.type) {
        ctx.globalAlpha = 0.3; 
        drawScene(ctx, w, h, App.ghostData, true);
        ctx.globalAlpha = 1.0;
    }

    // Disegna REALE
    drawScene(ctx, w, h, App.simData, false);
}

function drawScene(ctx, w, h, d, isGhost) {
    const type = d.type;
    const color = isGhost ? "#94a3b8" : "#4f46e5"; 
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const stroke = isDark ? '#fff' : '#333';
    const textCol = isGhost ? "rgba(0,0,0,0)" : (isDark ? '#cbd5e1' : '#0f172a');

    // ---------------------------------------------------------
    // A. CINEMATICA (MRU / MUA / NEWTON / CADUTA)
    // ---------------------------------------------------------
    if(type === 'mru' || type === 'mua' || type === 'newton') {
        const a = d.a || 0; const v0 = d.v || d.v0 || 0; const s0 = d.s0 || 0;
        const currS = s0 + v0 * App.currentTime + 0.5 * a * App.currentTime * App.currentTime;
        
        // Scala
        const ref = isGhost && App.simData ? App.simData : d;
        const refEndS = (ref.s0||0) + (ref.v||ref.v0||0)*ref.duration + 0.5*(ref.a||0)*ref.duration*ref.duration;
        let maxS = Math.max(Math.abs(ref.s0||0), Math.abs(refEndS)); 
        if(maxS < 10) maxS = 50; 
        const scale = (w - 100) / (maxS * 1.2); 
        
        const x = 50 + currS * scale; 
        const y = h / 2;

        // Disegno Binario
        if(!isGhost) {
            ctx.strokeStyle=isDark?'#334155':'#cbd5e1'; ctx.lineWidth=2; 
            ctx.beginPath(); ctx.moveTo(0,y+25); ctx.lineTo(w,y+25); ctx.stroke();
            for(let i=0; i<=10; i++) {
                let tx = 50 + (maxS/10 * i)*scale;
                if(tx<w) ctx.fillRect(tx, y+25, 1, 10);
            }
        }

        // Oggetto (Blocco)
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.roundRect(x-20, y-20, 40, 30, 4); ctx.fill();
        
        // Etichetta
        if(!isGhost) { 
            ctx.fillStyle=textCol; ctx.font="bold 12px Inter"; 
            ctx.fillText(currS.toFixed(1)+"m", x-15, y-35); 
        }
    }
    
    // ---------------------------------------------------------
    // B. ENERGIA CINETICA (Nuova Animazione Dinamica)
    // ---------------------------------------------------------
    else if(type === 'kinetic') {
        // Simuliamo un'accelerazione da 0 alla velocità target v
        const targetV = d.v; 
        const accelTime = 4; // Ci mette 4 secondi per arrivare a regime
        
        // Velocità attuale nell'animazione (finta, solo scenica)
        let simV = 0;
        if(App.currentTime < accelTime) {
            simV = (targetV / accelTime) * App.currentTime;
        } else {
            simV = targetV;
        }

        // Posizione (loop infinito per dare idea di velocità)
        const speedFactor = 50; 
        const bgOffset = (simV * speedFactor * App.currentTime) % 100;

        // 1. Sfondo in movimento (effetto velocità)
        if(!isGhost) {
            ctx.fillStyle = isDark ? '#1e293b' : '#f1f5f9';
            for(let i=0; i<w; i+=100) {
                ctx.fillRect(i - bgOffset, h/2 + 25, 40, 4); // Linee strada
            }
        }

        // 2. Macchina
        const cx = w/2 - 50; const cy = h/2;
        ctx.fillStyle = color;
        // Corpo auto
        ctx.beginPath(); ctx.roundRect(cx, cy-20, 100, 40, 10); ctx.fill();
        // Tetto
        ctx.fillStyle = isDark ? '#334155' : '#cbd5e1';
        ctx.beginPath(); ctx.roundRect(cx+20, cy-35, 60, 20, 5); ctx.fill();
        // Ruote (che girano!)
        ctx.fillStyle = '#333';
        const wheelRot = (App.currentTime * simV * 10) % (Math.PI*2);
        [cx+20, cx+80].forEach(wx => {
            ctx.save(); ctx.translate(wx, cy+20); ctx.rotate(wheelRot);
            ctx.fillRect(-8, -8, 16, 16); // Raggi ruota
            ctx.beginPath(); ctx.arc(0,0,12,0,Math.PI*2); ctx.stroke(); // Gomma
            ctx.restore();
        });

        // 3. BARRA ENERGIA (La parte didattica)
        if(!isGhost) {
            const currentEk = 0.5 * d.m * simV * simV;
            const maxEk = 0.5 * d.m * targetV * targetV;
            const barH = 150; 
            const fillH = (currentEk / maxEk) * barH;

            // Contenitore Barra
            const bx = w - 60; const by = h/2 - 75;
            ctx.strokeStyle = stroke; ctx.strokeRect(bx, by, 30, barH);
            
            // Riempimento (Gradiente)
            const grad = ctx.createLinearGradient(0, by+barH, 0, by);
            grad.addColorStop(0, "#22c55e"); // Verde basso
            grad.addColorStop(1, "#ef4444"); // Rosso alto
            ctx.fillStyle = grad;
            ctx.fillRect(bx+1, by + barH - fillH, 28, fillH);

            // Testo
            ctx.fillStyle = textCol; ctx.textAlign = "center";
            ctx.fillText("Ek", bx+15, by-10);
            ctx.fillText(currentEk.toFixed(0)+"J", bx+15, by+barH+20);
        }
    }

    // ---------------------------------------------------------
    // C. LEGGE DI OHM (Elettroni in movimento)
    // ---------------------------------------------------------
    else if(type === 'ohm' && !isGhost) {
        const cx=w/2, cy=h/2, rw=200, rh=120;
        
        // 1. Disegna Circuito
        ctx.strokeStyle=stroke; ctx.lineWidth=4; 
        ctx.strokeRect(cx-rw/2, cy-rh/2, rw, rh);

        // 2. Componenti (Resistenza e Batteria)
        // Resistenza (Top)
        ctx.fillStyle = isDark ? '#0f172a' : '#fff';
        ctx.fillRect(cx-30, cy-rh/2-10, 60, 20); // Cancella linea sotto
        ctx.beginPath(); ctx.moveTo(cx-30, cy-rh/2); 
        for(let i=0;i<6;i++) ctx.lineTo(cx-25+(i*10), cy-rh/2 + (i%2==0?-8:8)); 
        ctx.lineTo(cx+30, cy-rh/2); ctx.stroke();
        
        // Batteria (Bottom)
        ctx.fillRect(cx-15, cy+rh/2-10, 30, 20); // Cancella linea
        ctx.beginPath(); ctx.moveTo(cx-10, cy+rh/2-15); ctx.lineTo(cx-10, cy+rh/2+15); ctx.stroke(); // Polo -
        ctx.lineWidth=6; ctx.beginPath(); ctx.moveTo(cx+10, cy+rh/2-8); ctx.lineTo(cx+10, cy+rh/2+8); ctx.stroke(); // Polo +

        // 3. ELETTRONI ANIMATI (Puntini)
        // Velocità proporzionale alla corrente I
        // Se I=0, speed=0. Se I è alta, vanno veloci.
        const speed = d.I * 50; 
        const perimeter = 2*rw + 2*rh;
        const electrons = 10; // Numero palline
        
        ctx.fillStyle = "#fbbf24"; // Elettroni gialli/oro
        
        for(let i=0; i<electrons; i++) {
            // Posizione lungo il perimetro (0 -> perimeter)
            let dist = (i * (perimeter/electrons) + App.currentTime * speed) % perimeter;
            
            // Mappiamo 'dist' su coordinate X,Y del rettangolo
            let ex, ey;
            if(dist < rw) { // Lato Alto (da SX a DX)
                ex = (cx - rw/2) + dist; ey = cy - rh/2;
            } else if(dist < rw + rh) { // Lato Destro (Giù)
                ex = cx + rw/2; ey = (cy - rh/2) + (dist - rw);
            } else if(dist < 2*rw + rh) { // Lato Basso (da DX a SX)
                ex = (cx + rw/2) - (dist - (rw+rh)); ey = cy + rh/2;
            } else { // Lato Sinistro (Su)
                ex = cx - rw/2; ey = (cy + rh/2) - (dist - (2*rw+rh));
            }
            
            // Disegna elettrone se non è sopra la batteria/resistenza
            // (Un piccolo tocco di classe per non sovrapporsi ai simboli)
            const safeZoneRes = Math.abs(ex - cx) < 35 && Math.abs(ey - (cy-rh/2)) < 5;
            const safeZoneBat = Math.abs(ex - cx) < 20 && Math.abs(ey - (cy+rh/2)) < 5;
            
            if(!safeZoneRes && !safeZoneBat) {
                ctx.beginPath(); ctx.arc(ex, ey, 4, 0, Math.PI*2); ctx.fill();
            }
        }

        // Info Testo
        ctx.fillStyle=color; ctx.font="bold 16px Inter";
        ctx.textAlign = "left";
        ctx.fillText(`I = ${d.I.toFixed(2)} A`, cx+rw/2+15, cy);
        ctx.fillText(`R = ${d.R} Ω`, cx-20, cy-rh/2-25);
    }
    
    // ---------------------------------------------------------
    // D. HOOKE (Molla)
    // ---------------------------------------------------------
    else if(type === 'hooke') {
        const animX = (d.x / d.duration) * App.currentTime;
        const startX = 50; const endX = startX + 100 + (animX * 200); const y = h/2;
        if(!isGhost) { ctx.fillStyle=stroke; ctx.fillRect(startX-10, y-30, 10, 60); }
        ctx.beginPath(); ctx.moveTo(startX, y);
        for(let i=0; i<=12; i++) ctx.lineTo(startX + ((endX-startX)/12)*i, y + (i%2===0?-15:15));
        ctx.strokeStyle=color; ctx.lineWidth=3; ctx.stroke();
        ctx.fillStyle=color; ctx.fillRect(endX, y-20, 40, 40);
    }
    // ... dentro drawScene, dopo gli altri else if ...

    // ---------------------------------------------------------
    // E. PENDOLO SEMPLICE
    // ---------------------------------------------------------
    else if(type === 'pendulum') {
        // Parametri di visualizzazione
        const pivotX = w / 2;
        const pivotY = 50;
        
        // Scala: Adattiamo la lunghezza L all'altezza del canvas
        // Se L è molto grande (es. 10m), la scaliamo per farla entrare.
        // Se è piccola (0.1m), la ingrandiamo.
        // Usiamo una scala logaritmica o limitata per evitare fili infiniti.
        let displayL = 250; 
        
        // Calcolo oscillazione
        // Theta(t) = ThetaMax * cos(omega * t)
        // Omega = 2*PI / T
        const T = d.T || 2*Math.PI*Math.sqrt(d.L/d.g); // Fallback se T manca
        const omega = (2 * Math.PI) / T;
        const thetaMax = 0.25; // circa 15 gradi (piccole oscillazioni)
        
        // Angolo corrente
        const currentTheta = thetaMax * Math.cos(omega * App.currentTime);
        
        // Coordinate Bob (Pallina)
        const bobX = pivotX + displayL * Math.sin(currentTheta);
        const bobY = pivotY + displayL * Math.cos(currentTheta);

        // 1. Disegna Supporto (Soffitto)
        if(!isGhost) {
            ctx.fillStyle = stroke;
            ctx.fillRect(pivotX - 50, pivotY - 10, 100, 10);
            // Trattini obliqui per indicare che è fisso
            ctx.strokeStyle = stroke; ctx.lineWidth = 1;
            for(let i=-40; i<=40; i+=10) {
                ctx.beginPath(); ctx.moveTo(pivotX+i, pivotY-10); ctx.lineTo(pivotX+i+5, pivotY-15); ctx.stroke();
            }
        }

        // 2. Disegna Filo
        ctx.strokeStyle = isGhost ? color : (isDark ? '#cbd5e1' : '#333');
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pivotX, pivotY);
        ctx.lineTo(bobX, bobY);
        ctx.stroke();

        // 3. Disegna Massa (Bob)
        // La dimensione dipende dalla massa d.m (effetto visivo richiesto)
        // Base raggio = 15px, ogni kg aggiunge 2px (max 40px)
        const radius = Math.min(40, 15 + (d.m * 2));
        
        ctx.beginPath();
        ctx.arc(bobX, bobY, radius, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        
        // Effetto lucido sulla pallina (solo reale)
        if(!isGhost) {
            ctx.beginPath();
            ctx.arc(bobX - radius*0.3, bobY - radius*0.3, radius*0.3, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(255, 255, 255, 0.3)";
            ctx.fill();
            
            // Info dinamiche
            // Mostriamo l'angolo o la velocità
            /*
            ctx.fillStyle = textCol;
            ctx.font = "12px Inter";
            ctx.textAlign = "center";
            const deg = (currentTheta * 180 / Math.PI).toFixed(1);
            ctx.fillText(`${deg}°`, bobX, bobY + radius + 20);
            */
        }
    }
    // ---------------------------------------------------------
    // F. ARCHIMEDE (Fluidi)
    // ---------------------------------------------------------
    else if(type === 'archimedes') {
        // Livello acqua
        const waterY = h / 2 + 20;
        
        // Disegna Acqua (con leggera trasparenza)
        if(!isGhost) {
            ctx.fillStyle = "rgba(59, 130, 246, 0.3)"; // Blu acqua
            ctx.fillRect(0, waterY, w, h - waterY);
            // Linea superficie
            ctx.strokeStyle = "#3b82f6"; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(0, waterY); ctx.lineTo(w, waterY); ctx.stroke();
        }

        // Calcoli per il blocco
        // Dimensione visiva blocco (fissa 80x80 per chiarezza, o scalata col volume)
        const blockSize = 80; 
        const centerX = w / 2;
        
        // Logica Fisica: Dove si ferma?
        // Rapporto densità
        const ratio = d.rho_o / d.rho_f;
        let targetImmersion = 0; // 0 = fuori, 1 = tutto dentro
        let settleY = 0;

        if (ratio < 1) {
            // GALLEGGIA: Immerso parzialmente (Principio Archimede)
            targetImmersion = ratio; 
            // Posizione Y: Il centro del blocco sta sopra/sotto la linea d'acqua
            // Se immerso 50%, centro = waterY. 
            // Se immerso 20%, centro = waterY - (size/2) + (size*0.2)
            settleY = waterY - (blockSize/2) + (blockSize * targetImmersion);
        } else {
            // AFFONDA: Tocca il fondo
            targetImmersion = 1;
            settleY = h - blockSize/2 - 10; // 10px dal fondo
        }

        // Animazione caduta (Interpolazione semplice)
        // Parte da alto (y=50) e scende a settleY
        let animY = 50;
        if(App.currentTime < 2) {
            // Fase caduta in aria
            animY = 50 + (waterY - 50 - blockSize/2) * (App.currentTime/2);
        } else {
            // Fase in acqua (smorzata)
            const tWater = App.currentTime - 2;
            // Moto smorzato verso l'equilibrio
            const progress = Math.min(1, tWater / 3); 
            // Ease out cubic
            const ease = 1 - Math.pow(1 - progress, 3);
            animY = (waterY - blockSize/2) + (settleY - (waterY - blockSize/2)) * ease;
        }

        // Disegna Blocco
        ctx.fillStyle = color;
        // Se è ghost, rendiamolo più semplice
        ctx.beginPath();
        ctx.roundRect(centerX - blockSize/2, animY - blockSize/2, blockSize, blockSize, 4);
        ctx.fill();

        // Disegna Vettori (Solo quando in acqua e non ghost)
        if(!isGhost && animY > waterY - blockSize) {
            const vecX = centerX + blockSize/2 + 20;
            const vecY = animY;
            
            // Forza Peso (Rossa) - Proporzionale a rho_o
            const lenP = Math.min(60, d.rho_o / 20); 
            drawArrow(ctx, vecX, vecY, vecX, vecY + lenP, "#ef4444", "P");

            // Spinta Archimede (Verde) - Proporzionale a immersione
            // Se galleggia, all'equilibrio S = P.
            const lenS = Math.min(60, (d.rho_f * targetImmersion) / 20);
            drawArrow(ctx, vecX - 10, vecY, vecX - 10, vecY - lenS, "#10b981", "S");
        }
        
        // Etichetta stato
        if(!isGhost && App.currentTime > 4) {
            ctx.fillStyle = textCol; ctx.font = "bold 14px Inter"; ctx.textAlign = "center";
            const state = ratio < 1 ? "Galleggia" : "Affonda";
            ctx.fillText(state, centerX, animY - blockSize/2 - 10);
        }
    }
    // ---------------------------------------------------------
    // G. COULOMB (Versione Anti-Sovrapposizione)
    // ---------------------------------------------------------
    else if(type === 'coulomb') {
        const cx = w / 2; 
        const cy = h / 2;
        const radius = 30; 
        
        // Calcolo distanza visiva in pixel
        // Clampiamo per evitare che le sfere si compenetrino o escano dallo schermo
        let pxDist = Math.min(w - 150, Math.max(120, d.r * 250)); 
        
        const x1 = cx - pxDist / 2;
        const x2 = cx + pxDist / 2;
        
        // Colori e Simboli
        const c1 = d.q1 >= 0 ? "#ef4444" : "#3b82f6";
        const c2 = d.q2 >= 0 ? "#ef4444" : "#3b82f6";
        const txt1 = d.q1 >= 0 ? "+" : "-";
        const txt2 = d.q2 >= 0 ? "+" : "-";

        // 1. Linea Distanza
        if(!isGhost) {
            ctx.beginPath();
            ctx.moveTo(x1, cy + radius + 15);
            ctx.lineTo(x2, cy + radius + 15);
            ctx.strokeStyle = stroke; ctx.setLineDash([5, 5]); ctx.stroke(); ctx.setLineDash([]);
            ctx.fillStyle = textCol; ctx.textAlign = "center"; ctx.font = "12px Inter";
            ctx.fillText(`r = ${d.r.toFixed(3)}m`, cx, cy + radius + 30);
        }

        // 2. Disegna Sfere
        function drawChargeBall(x, col, sym) {
            ctx.beginPath(); ctx.arc(x, cy, radius, 0, Math.PI*2);
            ctx.fillStyle = isGhost ? col+"66" : col; ctx.fill();
            if(!isGhost) {
                const grad = ctx.createRadialGradient(x-10, cy-10, 5, x, cy, radius);
                grad.addColorStop(0, "rgba(255,255,255,0.4)"); grad.addColorStop(1, "rgba(0,0,0,0)");
                ctx.fillStyle = grad; ctx.fill();
                ctx.fillStyle = "#fff"; ctx.font = "bold 24px Arial"; 
                ctx.textAlign = "center"; ctx.textBaseline = "middle";
                ctx.fillText(sym, x, cy);
            }
        }
        drawChargeBall(x1, c1, txt1);
        drawChargeBall(x2, c2, txt2);

        // 3. VETTORI FORZA (Smart Clamping)
        if(!isGhost) {
            const isAttraction = (d.q1 * d.q2) < 0;
            
            // --- CALCOLO LUNGHEZZA SMART ---
            // Spazio disponibile tra le due sfere (meno un po' di margine)
            const gap = pxDist - (radius * 2); 
            // La freccia non può mai essere più lunga del 45% dello spazio vuoto
            const maxLenAvailable = Math.max(20, (gap / 2) - 10); 
            
            // Lunghezza base animata
            let baseLen = 60 * (1 + 0.1 * Math.sin(App.currentTime * 5));
            
            // Se si attraggono, LIMITIAMO la lunghezza allo spazio disponibile
            // Se si respingono, limitiamo comunque per non uscire dal canvas
            const arrowLen = Math.min(baseLen, maxLenAvailable);
            
            const arrowCol = "#f59e0b"; 

            if (isAttraction) {
                // ATTRAZIONE (Puntano al centro)
                drawArrow(ctx, x1 + radius, cy, x1 + radius + arrowLen, cy, arrowCol);
                drawArrow(ctx, x2 - radius, cy, x2 - radius - arrowLen, cy, arrowCol);
                
                // Etichette (Sopra le frecce)
                ctx.fillStyle = arrowCol; ctx.font = "bold 14px Inter";
                ctx.fillText("F", x1 + radius + arrowLen/2, cy - 15);
                ctx.fillText("F", x2 - radius - arrowLen/2, cy - 15);
                
            } else {
                // REPULSIONE (Puntano fuori)
                // Qui possiamo lasciarle un po' più lunghe se c'è spazio laterale
                const repLen = Math.min(arrowLen, 80); 
                
                drawArrow(ctx, x1 - radius, cy, x1 - radius - repLen, cy, arrowCol);
                drawArrow(ctx, x2 + radius, cy, x2 + radius + repLen, cy, arrowCol);
                
                ctx.fillStyle = arrowCol; ctx.font = "bold 14px Inter";
                ctx.fillText("F", x1 - radius - repLen/2, cy - 15);
                ctx.fillText("F", x2 + radius + repLen/2, cy - 15);
            }

            // Etichette Cariche
            ctx.fillStyle = textCol; ctx.font = "12px Inter";
            ctx.fillText("q1", x1, cy - radius - 15);
            ctx.fillText("q2", x2, cy - radius - 15);
        }
    }
   // ---------------------------------------------------------
    // H. GAS PERFETTI (Versione Finale: Caos + Clipping)
    // ---------------------------------------------------------
    else if(type === 'gas') {
        const cx = w / 2;
        const groundY = h - 50;
        
        // 1. Geometria Cilindro
        const maxDisplayV = 0.1; 
        // Clamp altezza pistone
        const pistonH = Math.min(300, Math.max(30, (d.V / maxDisplayV) * 300));
        const cylW = 200;
        const cylX = cx - cylW/2;
        const pistonY = groundY - pistonH;

        // 2. Colore Temperatura
        const safeT = Math.max(0, d.T || 0);
        const tempRatio = Math.min(1, safeT / 600);
        const r = Math.floor(255 * tempRatio);
        const b = Math.floor(255 * (1 - tempRatio));
        const particleCol = `rgb(${r}, 100, ${b})`;

        // 3. DISEGNA SFONDO CILINDRO (Dietro a tutto)
        ctx.fillStyle = isDark ? "#334155" : "#e2e8f0";
        ctx.fillRect(cylX - 10, groundY - 350, 10, 350); // Muro SX
        ctx.fillRect(cylX + cylW, groundY - 350, 10, 350); // Muro DX
        ctx.fillRect(cylX - 10, groundY, cylW + 20, 10); // Fondo

        // 4. MOLECOLE (Disegnate PRIMA del pistone così stanno "sotto")
        const numParticles = Math.min(150, Math.max(10, (d.n || 1) * 30));
        const globalSpeed = Math.sqrt(safeT) * 8; // Velocità base termica

        ctx.fillStyle = particleCol;
        
        // Limiti interni precisi (dove possono rimbalzare)
        // Sottraiamo il raggio della pallina (3px) per non farla compenetrare nel muro
        const boundsW = cylW - 8; 
        const boundsH = pistonH - 8;

        for(let i=0; i<numParticles; i++) {
            // GENERATORE DI CAOS (Pseudo-Random deterministico)
            // Usiamo numeri primi e funzioni non lineari per evitare pattern ripetitivi
            // Questo crea un "DNA" unico per ogni particella basato sul suo indice 'i'
            const seed1 = Math.sin(i * 12.9898) * 43758.5453; // Algoritmo hash comune
            const seed2 = Math.cos(i * 78.233) * 43758.5453;
            
            // Ogni particella ha velocità leggermente diverse su X e Y
            // Prendiamo la parte decimale del seed per avere un numero 0..1
            const randFactor = (seed1 - Math.floor(seed1)); 
            const speedX = globalSpeed * (0.8 + randFactor * 0.4); // +/- 20% velocità
            const speedY = globalSpeed * (0.8 + (seed2 - Math.floor(seed2)) * 0.4);

            // Offset di partenza enorme per desincronizzare
            const offsetX = Math.abs(seed1) * 1000;
            const offsetY = Math.abs(seed2) * 1000;

            // MOTO A ZIG-ZAG (Onda Triangolare)
            // Posizione X
            const travelX = (App.currentTime * speedX + offsetX) % (2 * boundsW);
            const posX = Math.abs(travelX - boundsW);
            
            // Posizione Y
            const travelY = (App.currentTime * speedY + offsetY) % (2 * boundsH);
            const posY = Math.abs(travelY - boundsH);
            
            // Coordinate assolute (+4 per margine raggio)
            const pX = cylX + 4 + posX;
            const pY = groundY - 4 - posY;

            ctx.beginPath();
            ctx.arc(pX, pY, 3, 0, Math.PI*2);
            ctx.fill();
        }
        // 5. DISEGNA PISTONE (Disegnato DOPO le molecole)
        if(!isGhost) {
            // Coordinate maniglia
            const handleH = 100; 
            const handleY = pistonY - handleH; 
            
            // A. Corpo pistone e Asta
            ctx.fillStyle = "#94a3b8"; 
            ctx.fillRect(cylX, pistonY, cylW, 20); // Testa
            ctx.fillRect(cx - 5, handleY, 10, handleH); // Asta verticale
            
            // B. Maniglia (Piattello)
            ctx.fillStyle = "#475569";
            // Allarghiamo leggermente la maniglia a 90px per ospitare meglio i pesi
            const handleW = 90;
            ctx.fillRect(cx - handleW/2, handleY, handleW, 10); 
            
            // C. PESI A PIRAMIDE (IMPILATI)
            // Calcoliamo il numero totale di pesi
            let weightsLeft = Math.min(12, Math.floor(d.P / 12000));
            
            if (weightsLeft > 0) {
                ctx.fillStyle = "#1e293b"; // Colore scuro
                const wSize = 20;   // Larghezza peso
                const wHeight = 10; // Altezza peso
                const wGap = 2;     // Spazio orizzontale
                const maxPerRow = 3; // Massimo 3 pesi per strato (3*20 + 2*2 = 64px < 90px)

                let currentRowY = handleY - wHeight; // Si parte appoggiati sulla maniglia

                // Ciclo che costruisce gli strati dal basso verso l'alto
                while(weightsLeft > 0) {
                    // Quanti pesi in questo strato? (Max 3 o quelli che rimangono)
                    let countInRow = Math.min(weightsLeft, maxPerRow);

                    // Calcola larghezza totale della riga per centrarla
                    let rowWidth = countInRow * wSize + (countInRow - 1) * wGap;
                    let startX = cx - rowWidth / 2;

                    // Disegna la riga orizzontale
                    for(let i=0; i<countInRow; i++) {
                        ctx.fillRect(startX + i * (wSize + wGap), currentRowY, wSize, wHeight);
                    }

                    // Preparati per lo strato successivo (sali di un livello)
                    weightsLeft -= countInRow;
                    currentRowY -= (wHeight + 1); // Sale di altezza + 1px di bordo
                }
            }
            
            // Etichetta Volume
            ctx.fillStyle = textCol; ctx.font = "bold 12px Inter"; ctx.textAlign = "left";
            ctx.fillText(`V = ${d.V.toFixed(3)} m³`, cylX + cylW + 15, pistonY + 10);
            
        } else {
            // Ghost
            ctx.strokeStyle = color; ctx.lineWidth=2;
            ctx.strokeRect(cylX, pistonY, cylW, 20);
        }
        
    }
   // ---------------------------------------------------------
    // I. EFFETTO DOPPLER (Start Fix + Visual Result)
    // ---------------------------------------------------------
    else if(type === 'doppler') {
        const centerY = h / 2 + 20;
        const groundY = centerY + 30;
        const scalePx = w / 600; 
        
        // FIX POSIZIONE: Parte da 50px (visibile) e va a destra
        // Ciclo: dopo che esce a destra (w+100), torna a sinistra (-100)
        const trackWidth = w + 200;
        const startOffset = 50; 
        const totalDist = d.vs * App.currentTime * scalePx;
        const srcX = (startOffset + totalDist) % trackWidth - 50; // -50 per margine rientro
        
        const obsX = w - 100;

        // Strada
        if(!isGhost) {
            ctx.fillStyle = isDark ? "#334155" : "#e2e8f0"; ctx.fillRect(0, groundY, w, h-groundY);
            ctx.strokeStyle = isDark ? "#475569" : "#cbd5e1"; ctx.lineWidth=2;
            ctx.beginPath(); ctx.moveTo(0, groundY); ctx.lineTo(w, groundY); ctx.stroke();
            ctx.setLineDash([20, 20]); ctx.beginPath(); ctx.moveTo(0, groundY+40); ctx.lineTo(w, groundY+40); ctx.stroke(); ctx.setLineDash([]);
        }

        // 1. Onde
        const waveInterval = 0.5; 
        const maxWaves = Math.floor(App.currentTime / waveInterval);
        ctx.lineWidth = 2;

        for(let i = 0; i <= maxWaves; i++) {
            const tEmit = i * waveInterval; 
            const age = App.currentTime - tEmit; 
            
            if(age > 0 && age < 8) {
                // Calcoliamo dove era la sorgente quando ha emesso questa onda
                // Usiamo la stessa logica di srcX ma al tempo tEmit
                const distAtEmit = d.vs * tEmit * scalePx;
                // Importante: le onde non "loopano" graficamente, devono seguire l'ambulanza corrente
                // Se l'ambulanza ha fatto il giro, l'onda vecchia sparisce naturalmente col tempo
                
                // Centro onda = posizione emissione relativa al giro attuale
                const currentCycle = Math.floor((startOffset + totalDist) / trackWidth);
                const emitCycle = Math.floor((startOffset + distAtEmit) / trackWidth);
                
                if(currentCycle === emitCycle) {
                    const waveCenterX = ((startOffset + distAtEmit) % trackWidth) - 50;
                    const radius = d.v * age * scalePx;
                    const alpha = Math.max(0, 1 - (radius / (h*0.8)));
                    
                    ctx.strokeStyle = isGhost ? color : (isDark ? `rgba(100, 200, 255, ${alpha})` : `rgba(0, 100, 200, ${alpha})`);
                    ctx.beginPath(); ctx.arc(waveCenterX, centerY, radius, 0, Math.PI*2); ctx.stroke();
                }
            }
        }

        // 2. SORGENTE (Ambulanza con Ruote)
        if(!isGhost) {
            // Corpo Rosso
            ctx.fillStyle = "#ef4444"; 
            ctx.beginPath(); ctx.roundRect(srcX - 25, centerY - 15, 50, 30, 4); ctx.fill();
            
            // Finestrino Azzurro
            ctx.fillStyle = "#bae6fd";
            ctx.beginPath(); ctx.roundRect(srcX + 5, centerY - 10, 15, 12, 2); ctx.fill();
            
            // RUOTE (Reinserite!)
            ctx.fillStyle = "#333";
            ctx.beginPath(); ctx.arc(srcX - 15, centerY + 15, 6, 0, Math.PI*2); ctx.fill();
            ctx.beginPath(); ctx.arc(srcX + 15, centerY + 15, 6, 0, Math.PI*2); ctx.fill();
            
            // Sirena Lampeggiante
            ctx.fillStyle = (Math.floor(App.currentTime * 10) % 2 === 0) ? "#3b82f6" : "#ffffff";
            ctx.beginPath(); ctx.arc(srcX, centerY - 20, 6, 0, Math.PI*2); ctx.fill();
            
            // Etichetta Vs
            ctx.fillStyle = textCol; ctx.font = "bold 12px Inter"; ctx.textAlign = "center";
            ctx.fillText("Vs", srcX, centerY + 35);
        } else {
            // Ghost (corpo semplice)
            ctx.fillStyle = color; ctx.fillRect(srcX - 25, centerY - 15, 50, 30);
        }

        // 3. Osservatore e RISULTATO
        if(!isGhost) {
            ctx.fillStyle = "#10b981"; 
            ctx.beginPath(); ctx.arc(obsX, centerY - 20, 8, 0, Math.PI*2); ctx.fill(); 
            ctx.fillRect(obsX - 8, centerY - 12, 16, 27); 
            
            ctx.fillStyle = textCol; ctx.textAlign = "center";
            ctx.fillText("Tu", obsX, centerY + 35);

            // FIX RISULTATO: Mostra la frequenza percepita quando l'onda arriva
            if (srcX < obsX && srcX > obsX - 450) {
                // Box Risultato sopra la testa
                ctx.fillStyle = isDark ? "#064e3b" : "#ecfdf5";
                ctx.strokeStyle = "#10b981"; ctx.lineWidth = 1;
                ctx.beginPath(); ctx.roundRect(obsX - 40, centerY - 65, 80, 25, 4); 
                ctx.fill(); ctx.stroke();
                
                // Testo Valore
                ctx.fillStyle = "#10b981"; ctx.font = "bold 14px Inter";
                // Mostra il valore calcolato (passato via d.f_obs)
                const valShow = d.f_obs ? d.f_obs.toFixed(0) : "---";
                ctx.fillText(`${valShow} Hz`, obsX, centerY - 48);
            }
        }
    }
    // ---------------------------------------------------------
    // J. DOPPLER ALLONTANAMENTO (Speculare)
    // ---------------------------------------------------------
    else if(type === 'doppler_away') {
        const centerY = h / 2 + 20;
        const groundY = centerY + 30;
        const scalePx = w / 600; 
        
        // POSIZIONE SORGENTE (Parte da SX e va a DX, allontanandosi)
        // Osservatore fisso a sinistra
        const obsX = 100;
        
        // Sorgente parte vicino all'osservatore
        const startX = 120; 
        const trackWidth = w + 100;
        // Ciclo semplice: va verso destra all'infinito (loop)
        const srcX = startX + (d.vs * App.currentTime * scalePx) % (w - startX);

        // Strada
        if(!isGhost) {
            ctx.fillStyle = isDark ? "#334155" : "#e2e8f0"; ctx.fillRect(0, groundY, w, h-groundY);
            ctx.strokeStyle = isDark ? "#475569" : "#cbd5e1"; ctx.lineWidth=2;
            ctx.beginPath(); ctx.moveTo(0, groundY); ctx.lineTo(w, groundY); ctx.stroke();
            ctx.setLineDash([20, 20]); ctx.beginPath(); ctx.moveTo(0, groundY+40); ctx.lineTo(w, groundY+40); ctx.stroke(); ctx.setLineDash([]);
        }

        // 1. Onde (Stessa logica, ma visualmente si allargano dietro)
        const waveInterval = 0.5; 
        const maxWaves = Math.floor(App.currentTime / waveInterval);
        ctx.lineWidth = 2;

        for(let i = 0; i <= maxWaves; i++) {
            const tEmit = i * waveInterval; 
            const age = App.currentTime - tEmit; 
            
            if(age > 0 && age < 8) {
                // Posizione storica della sorgente (senza loop complesso per semplicità visiva nel breve tragitto)
                // In questo caso semplice: startX + v*t
                // Per il loop corretto:
                const totalDistAtEmit = d.vs * tEmit * scalePx;
                const currentDist = d.vs * App.currentTime * scalePx;
                
                // Disegna solo se l'onda appartiene al ciclo attuale
                const cycleLen = w - startX;
                if (Math.floor(totalDistAtEmit / cycleLen) === Math.floor(currentDist / cycleLen)) {
                     const waveCenterX = startX + (totalDistAtEmit % cycleLen);
                     const radius = d.v * age * scalePx;
                     const alpha = Math.max(0, 1 - (radius / (h*0.8)));
                     
                     ctx.strokeStyle = isGhost ? color : (isDark ? `rgba(100, 200, 255, ${alpha})` : `rgba(0, 100, 200, ${alpha})`);
                     ctx.beginPath(); ctx.arc(waveCenterX, centerY, radius, 0, Math.PI*2); ctx.stroke();
                }
            }
        }

        // 2. Osservatore (A Sinistra)
        if(!isGhost) {
            ctx.fillStyle = "#10b981"; 
            ctx.beginPath(); ctx.arc(obsX, centerY - 20, 8, 0, Math.PI*2); ctx.fill(); 
            ctx.fillRect(obsX - 8, centerY - 12, 16, 27); 
            ctx.fillStyle = textCol; ctx.textAlign = "center"; ctx.fillText("Tu", obsX, centerY + 35);

            // Risultato (sempre visibile perché l'ambulanza si allontana da lui)
            ctx.fillStyle = isDark ? "#064e3b" : "#ecfdf5";
            ctx.strokeStyle = "#10b981"; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.roundRect(obsX - 40, centerY - 65, 80, 25, 4); ctx.fill(); ctx.stroke();
            
            ctx.fillStyle = "#10b981"; ctx.font = "bold 14px Inter";
            const valShow = d.f_obs ? d.f_obs.toFixed(0) : "---";
            ctx.fillText(`${valShow} Hz`, obsX, centerY - 48);
        }

        // 3. Sorgente (A Destra)
        if(!isGhost) {
            ctx.fillStyle = "#ef4444"; 
            ctx.beginPath(); ctx.roundRect(srcX - 25, centerY - 15, 50, 30, 4); ctx.fill();
            ctx.fillStyle = "#bae6fd";
            ctx.beginPath(); ctx.roundRect(srcX + 5, centerY - 10, 15, 12, 2); ctx.fill();
            ctx.fillStyle = "#333";
            ctx.beginPath(); ctx.arc(srcX - 15, centerY + 15, 6, 0, Math.PI*2); ctx.fill();
            ctx.beginPath(); ctx.arc(srcX + 15, centerY + 15, 6, 0, Math.PI*2); ctx.fill();
            
            // Lampeggiante
            if(Math.sin(App.currentTime * 15) > 0) {
                ctx.fillStyle = "#3b82f6"; ctx.beginPath(); ctx.arc(srcX, centerY - 20, 6, 0, Math.PI*2); ctx.fill();
            } else {
                ctx.fillStyle = "#94a3b8"; ctx.beginPath(); ctx.arc(srcX, centerY - 20, 4, 0, Math.PI*2); ctx.fill();
            }

            ctx.fillStyle = textCol; ctx.font = "bold 12px Inter"; ctx.textAlign = "center";
            ctx.fillText("Vs", srcX, centerY + 40);
            drawArrow(ctx, srcX, centerY + 25, srcX + 40, centerY + 25, textCol); // Freccia verso destra
        } else {
            ctx.fillStyle = color; ctx.fillRect(srcX - 25, centerY - 15, 50, 30);
        }
    }
    // ---------------------------------------------------------
    // K. CAMPO MAGNETICO (Filo Infinito)
    // ---------------------------------------------------------
    else if(type === 'biot') {
        const cx = w / 2;
        const cy = h / 2;
        
        // Scala: Adattiamo in modo che la distanza r sia visibile
        // Disegniamo il sensore a distanza proporzionale
        let pxR = Math.min(h/2 - 20, Math.max(60, d.r * 1000)); // Scala dinamica fittizia per visibilità
        
        // Direzione Corrente
        const isOut = d.I >= 0; // Uscente (puntino) o Entrante (X)
        const wireColor = "#f59e0b"; // Arancione Rame
        const fieldColor = isDark ? "#38bdf8" : "#0284c7"; // Azzurro campo

        // 1. DISEGNA LINEE DI CAMPO (Cerchi concentrici)
        // Disegniamo 3 cerchi per rappresentare il campo
        if(!isGhost) {
            ctx.lineWidth = 2;
            for(let i=1; i<=3; i++) {
                const radius = i * (pxR / 2.5); // Cerchi a distanze diverse
                const alpha = 1 - (i*0.2); // Più lontani, più trasparenti
                
                ctx.strokeStyle = isDark ? `rgba(56, 189, 248, ${alpha})` : `rgba(2, 132, 199, ${alpha})`;
                ctx.beginPath();
                ctx.arc(cx, cy, radius, 0, Math.PI*2);
                ctx.stroke();

                // Frecce sulla linea di campo
                // Se I>0 (Out) -> Antiorario. Se I<0 (In) -> Orario.
                const arrowAngle = App.currentTime * 0.5 + (i); // Ruotano lentamente
                const ax = cx + radius * Math.cos(arrowAngle);
                const ay = cy + radius * Math.sin(arrowAngle);
                
                // Direzione tangente
                // Tangente antioraria: (-sin, cos). Tangente oraria: (sin, -cos)
                const dir = isOut ? 1 : -1;
                const tx = ax - 15 * Math.sin(arrowAngle) * dir;
                const ty = ay + 15 * Math.cos(arrowAngle) * dir;
                
                drawArrow(ctx, ax, ay, tx, ty, ctx.strokeStyle);
            }
        }

        // 2. DISEGNA IL FILO (Sezione)
        const wRad = 25;
        ctx.fillStyle = wireColor;
        ctx.beginPath(); ctx.arc(cx, cy, wRad, 0, Math.PI*2); ctx.fill();
        
        // Simbolo Corrente
        ctx.strokeStyle = "#78350f"; ctx.lineWidth = 3; ctx.fillStyle = "#78350f";
        if(isOut) {
            // PUNTINO (Uscente)
            ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI*2); ctx.fill();
            ctx.beginPath(); ctx.arc(cx, cy, 15, 0, Math.PI*2); ctx.stroke();
        } else {
            // X (Entrante)
            ctx.beginPath(); 
            ctx.moveTo(cx-10, cy-10); ctx.lineTo(cx+10, cy+10);
            ctx.moveTo(cx+10, cy-10); ctx.lineTo(cx-10, cy+10);
            ctx.stroke();
        }
        
        // Etichetta I
        if(!isGhost) {
            ctx.fillStyle = textCol; ctx.font = "bold 16px Inter"; ctx.textAlign = "center";
            ctx.fillText(`I = ${d.I} A`, cx, cy - 35);
        }

        // 3. SENSORE / PUNTO DI MISURA (a distanza r)
        // Lo facciamo orbitare per mostrare che B è uguale su tutta la circonferenza
        if(!isGhost) {
            const probeAngle = -App.currentTime * 0.2; // Orbita lenta
            const px = cx + pxR * Math.cos(probeAngle);
            const py = cy + pxR * Math.sin(probeAngle);
            
            // Punto
            ctx.fillStyle = "#ef4444"; 
            ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI*2); ctx.fill();
            
            // Vettore B nel punto (Tangente)
            const bLen = 50;
            const dir = isOut ? 1 : -1;
            // Vettore tangente
            const bx = px - bLen * Math.sin(probeAngle) * dir;
            const by = py + bLen * Math.cos(probeAngle) * dir;
            
            drawArrow(ctx, px, py, bx, by, "#ef4444");
            
            // Etichetta B e r
            ctx.fillStyle = "#ef4444"; ctx.font = "bold 14px Inter";
            ctx.fillText("B", bx + 10, by);
            
            // Linea raggio tratteggiata
            ctx.strokeStyle = textCol; ctx.setLineDash([3,3]); ctx.lineWidth=1;
            ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, py); ctx.stroke(); ctx.setLineDash([]);
            
            // Testo raggio a metà linea
            ctx.fillStyle = textCol; 
            ctx.fillText(`r`, (cx+px)/2, (cy+py)/2 - 5);
        }
    }
  // ---------------------------------------------------------
// L. PIANO INCLINATO (Ristrutturato)
// ---------------------------------------------------------
else if(type === 'piano') {
    const rad = d.theta * Math.PI / 180;
    const bSize = 50;
    const xBase = 100, yBase = h - 80;
    const drawW = w - 200;
    const drawH = Math.min(drawW * Math.tan(rad), h - 180);
    const realW = drawH / Math.tan(rad);

    // 1. Piano
    ctx.fillStyle = isDark ? "#1e293b" : "#f1f5f9";
    ctx.beginPath();
    ctx.moveTo(xBase, yBase);
    ctx.lineTo(xBase + realW, yBase);
    ctx.lineTo(xBase, yBase - drawH);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = textCol; ctx.stroke();

    // 2. Moto
    const ipo = Math.sqrt(realW**2 + drawH**2);
    let s = 0.5 * d.a * (App.currentTime ** 2) * 40; 
    if (s > ipo - bSize) s = ipo - bSize;

    const curX = xBase + s * Math.cos(rad);
    const curY = (yBase - drawH) + s * Math.sin(rad);

    // 3. Cubo Tangente
    ctx.save();
    ctx.translate(curX, curY);
    ctx.rotate(rad);
    ctx.fillStyle = "rgba(59, 130, 246, 0.75)";
    ctx.fillRect(0, -bSize, bSize, bSize);
    ctx.strokeStyle = "#1e3a8a"; ctx.strokeRect(0, -bSize, bSize, bSize);

    if(!isGhost) {
        const cx = bSize/2, cy = -bSize/2;
        drawArrow(ctx, cx, cy, cx, cy - 50, "#10b981"); // Normale
        drawArrow(ctx, cx, cy, cx - 40, cy, "#f59e0b"); // Attrito
        drawArrow(ctx, cx, cy, cx + 50, cy, "#ef4444"); // Peso//
    }
    ctx.restore();

    // 4. Peso Verticale
    if(!isGhost) {
        const wx = curX + (bSize/2)*Math.cos(rad) - (-bSize/2)*Math.sin(rad);
        const wy = curY + (bSize/2)*Math.sin(rad) + (-bSize/2)*Math.cos(rad);
        drawArrow(ctx, wx, wy, wx, wy + 60, "#6366f1");
    }
}
// ---------------------------------------------------------
// M. TORRICELLI (Layout Alzato)
// ---------------------------------------------------------
else if(type === 'torricelli') {
    // LAYOUT: Alziamo il pavimento per non coprire il getto coi pulsanti
    const groundY = h - 140; // Molto spazio sotto
    const scale = 25; // Scala ridotta per far stare tutto
    
    // Dimensioni in pixel
    const pxH = d.H * scale; // Altezza foro
    const pxh = d.h * scale; // Acqua sopra
    
    const tankX = 60;
    const tankW = 80;
    const holeY = groundY - pxH;
    const waterY = holeY - pxh;
    
    // 1. Pavimento
    ctx.strokeStyle = textCol; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, groundY); ctx.lineTo(w, groundY); ctx.stroke();
    // Tratteggio terreno
    ctx.fillStyle = isDark ? "#334155" : "#cbd5e1";
    ctx.fillRect(0, groundY, w, 15);

    // 2. Acqua (Rettangolo)
    ctx.fillStyle = "rgba(59, 130, 246, 0.5)";
    ctx.fillRect(tankX, waterY, tankW, pxh + pxH); // Acqua fino a terra per semplicità visiva

    // 3. Serbatoio (Contorno)
    ctx.strokeStyle = textCol; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tankX, groundY); ctx.lineTo(tankX, waterY - 20); // SX
    ctx.moveTo(tankX + tankW, waterY - 20); ctx.lineTo(tankX + tankW, holeY - 5); // DX sopra
    ctx.moveTo(tankX + tankW, holeY + 5); ctx.lineTo(tankX + tankW, groundY); // DX sotto
    ctx.moveTo(tankX, groundY); ctx.lineTo(tankX + tankW, groundY); // Fondo
    ctx.stroke();

    // 4. Parabola del Getto
    if (d.v > 0) {
        ctx.beginPath();
        ctx.strokeStyle = "#3b82f6"; ctx.lineWidth = 3;
        ctx.moveTo(tankX + tankW, holeY);
        
        const g = 9.81;
        const maxDistPx = d.x * scale;
        
        for(let dx = 0; dx <= maxDistPx; dx += 2) {
            let xReal = dx / scale; 
            let yReal = 0.5 * g * (xReal / d.v)**2; 
            let py = holeY + (yReal * scale);
            if (py > groundY) break;
            ctx.lineTo(tankX + tankW + dx, py);
        }
        ctx.stroke();
        
        // Pallino all'impatto (se tocca terra)
        const hitX = tankX + tankW + maxDistPx;
        ctx.fillStyle = "#3b82f6";
        ctx.beginPath(); ctx.arc(hitX, groundY, 5, 0, Math.PI*2); ctx.fill();
        
        // Etichetta Gittata (Sotto il pavimento per chiarezza)
        if(!isGhost) {
            ctx.fillStyle = textCol; ctx.textAlign = "center";
            ctx.fillText(`x = ${d.x.toFixed(2)}m`, hitX, groundY + 25);
        }
    }

    // 5. Quote e Variabili
    if(!isGhost) {
        ctx.fillStyle = textCol; ctx.font = "12px Inter"; ctx.textAlign = "right";
        
        // Quota h (Acqua)
        ctx.fillText(`h=${d.h}m`, tankX - 10, (waterY + holeY)/2);
        // Linea verticale h
        ctx.beginPath(); ctx.lineWidth=1;
        ctx.moveTo(tankX-5, waterY); ctx.lineTo(tankX-5, holeY); ctx.stroke();
        
        // Quota H (Foro)
        ctx.fillText(`H=${d.H}m`, tankX - 10, (holeY + groundY)/2);
        // Linea verticale H
        ctx.beginPath();
        ctx.moveTo(tankX-5, holeY); ctx.lineTo(tankX-5, groundY); ctx.stroke();
        
        // Freccia Velocità
        drawArrow(ctx, tankX + tankW, holeY, tankX + tankW + 40, holeY, "#ef4444");
        ctx.textAlign = "left";
        ctx.fillStyle = "#ef4444"; ctx.fillText("v", tankX + tankW + 45, holeY - 5);
    }
}
// ---------------------------------------------------------
// N. RIFRAZIONE (Ottica Geometrica)
// ---------------------------------------------------------
else if(type === 'snell') {
    const cy = h / 2; // Linea di separazione orizzontale
    const cx = w / 2; // Punto di incidenza
    const rayLen = Math.min(w, h) * 0.4; // Lunghezza raggi visiva

    // 1. Sfondi Mezzi (Colori diversi in base all'indice)
    // Più n è alto, più il colore è "denso" (scuro/blu)
    const alpha1 = Math.min(0.8, (d.n1 - 1) * 0.5);
    const alpha2 = Math.min(0.8, (d.n2 - 1) * 0.5);
    
    // Mezzo 1 (Sopra)
    ctx.fillStyle = isDark ? `rgba(200, 230, 255, ${0.1 + alpha1/3})` : `rgba(200, 230, 255, ${alpha1})`;
    ctx.fillRect(0, 0, w, cy);
    // Mezzo 2 (Sotto)
    ctx.fillStyle = isDark ? `rgba(180, 220, 255, ${0.1 + alpha2/3})` : `rgba(180, 220, 255, ${alpha2})`;
    ctx.fillRect(0, cy, w, h/2);

    // Linea di separazione
    ctx.strokeStyle = textCol; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(w, cy); ctx.stroke();
    
    // Linea Normale (Tratteggiata verticale)
    ctx.strokeStyle = "rgba(150, 150, 150, 0.7)"; ctx.setLineDash([5, 5]); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cx, cy - 150); ctx.lineTo(cx, cy + 150); ctx.stroke();
    ctx.setLineDash([]);

    // --- CALCOLO VETTORI RAGGI ---
    // th1 è rispetto alla normale.
    // Incidente (dal quadrante in alto a sinistra)
    const rad1 = d.th1 * Math.PI / 180;
    // Coordinate partenza raggio (x negativa rispetto al centro, y negativa)
    const xInc = cx - rayLen * Math.sin(rad1);
    const yInc = cy - rayLen * Math.cos(rad1);

    // 2. Raggio Incidente (Rosso Laser)
    ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(xInc, yInc); ctx.lineTo(cx, cy); ctx.stroke();
    // Freccia direzione
    drawArrow(ctx, xInc, yInc, (xInc+cx)/2, (yInc+cy)/2, "#ef4444");

    // 3. Raggio Uscente (Rifratto o Riflesso)
    ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 3; // Un po' più sottile perché perde energia (simulato)
    
    if (d.totalRef) {
        // RIFLESSIONE TOTALE (Rimbalza su, simmetrico)
        const xRefl = cx + rayLen * Math.sin(rad1);
        const yRefl = cy - rayLen * Math.cos(rad1);
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(xRefl, yRefl); ctx.stroke();
        
        if(!isGhost) {
            ctx.fillStyle = "#ef4444"; ctx.font = "bold 12px Inter";
            ctx.fillText("Riflessione Totale!", cx + 20, cy - 20);
        }
    } else {
        // RIFRAZIONE (Passa sotto)
        const rad2 = d.th2 * Math.PI / 180;
        const xRefr = cx + rayLen * Math.sin(rad2);
        const yRefr = cy + rayLen * Math.cos(rad2);
        
        // Disegna raggio
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(xRefr, yRefr); ctx.stroke();
        drawArrow(ctx, cx, cy, (cx+xRefr)/2, (cy+yRefr)/2, "#ef4444");

        // Archi degli angoli
        if(!isGhost) {
            ctx.strokeStyle = textCol; ctx.lineWidth = 1;
            // Arco Th1
            ctx.beginPath(); ctx.arc(cx, cy, 40, -Math.PI/2 - rad1, -Math.PI/2); ctx.stroke();
            ctx.fillStyle = textCol; ctx.fillText(`θ1=${d.th1}°`, cx - 50, cy - 50);
            
            // Arco Th2
            ctx.beginPath(); ctx.arc(cx, cy, 40, Math.PI/2, Math.PI/2 - rad2, true); ctx.stroke();
            ctx.fillStyle = textCol; ctx.fillText(`θ2=${d.th2.toFixed(1)}°`, cx + 20, cy + 50);
        }
    }

    // Etichette Mezzi
    if(!isGhost) {
        ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.font = "bold 14px Inter";
        ctx.textAlign = "left";
        ctx.fillText(`n1 = ${d.n1}`, 10, 30);
        ctx.fillText(`n2 = ${d.n2}`, 10, h - 20);
    }
}
// ---------------------------------------------------------
// O. KEPLERO (Moto Orbitale Ellittico)
// ---------------------------------------------------------
else if(type === 'keplero') {
    const cx = w / 2;
    const cy = h / 2;
    const scale = 100; // Scala visiva dell'orbita

    // Parametri ellisse visiva (usiamo l'eccentricità d.e)
    const viewA = 120; // Semiasse maggiore in pixel
    const viewB = viewA * Math.sqrt(1 - d.e * d.e); // Semiasse minore
    const focusDist = viewA * d.e; // Distanza del fuoco dal centro

    // 1. Orbita (Ellisse)
    ctx.strokeStyle = "rgba(150, 150, 150, 0.3)"; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(cx, cy, viewA, viewB, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 2. Stella (nel Fuoco)
    const starX = cx - focusDist;
    const starY = cy;
    ctx.fillStyle = "#fbbf24"; // Giallo Sole
    ctx.beginPath(); ctx.arc(starX, starY, 15, 0, Math.PI*2); ctx.fill();
    // Bagliore stella
    const grad = ctx.createRadialGradient(starX, starY, 5, starX, starY, 30);
    grad.addColorStop(0, "rgba(251, 191, 36, 0.5)");
    grad.addColorStop(1, "transparent");
    ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(starX, starY, 30, 0, Math.PI*2); ctx.fill();

    // 3. Posizione Pianeta (Animazione non lineare)
    // Usiamo l'Anomalia Eccentrica per simulare la velocità corretta
    // M = E - e*sin(E) -> per semplicità usiamo un'approssimazione temporale
    const timeFactor = (App.currentTime * 2) / (d.T / 86400 / 365); // Velocità basata sul tempo
    const E = timeFactor; // Approssimazione: il pianeta si muove
    
    // Coordinate relative al centro dell'ellisse
    const planetX = viewA * Math.cos(E);
    const planetY = viewB * Math.sin(E);

    // 4. Disegno Pianeta
    ctx.fillStyle = "#3b82f6"; // Blu terra
    ctx.beginPath(); ctx.arc(cx + planetX, cy + planetY, 8, 0, Math.PI*2); ctx.fill();

    // 5. Vettore Velocità (Direzione tangente)
    if(!isGhost) {
        // La tangente all'ellisse in (x,y) è (-a*sin(E), b*cos(E))
        const vx = -viewA * Math.sin(E);
        const vy = viewB * Math.cos(E);
        const vMag = Math.sqrt(vx*vx + vy*vy) * 0.3;
        drawArrow(ctx, cx + planetX, cy + planetY, cx + planetX + (vx/vMag)*40, cy + planetY + (vy/vMag)*40, "#ef4444");
        
        // Linea raggio vettore (per la 2° legge)
        ctx.strokeStyle = "rgba(59, 130, 246, 0.2)"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(starX, starY); ctx.lineTo(cx + planetX, cy + planetY); ctx.stroke();
    }
}
// ---------------------------------------------------------
// P. CINEMATICA (Animazione Pulita)
// ---------------------------------------------------------
else if(type === 'circolare_cin') {
        const cx = w / 2, cy = h / 2;
        const margin = 60;
        const visualR = Math.min(w, h) / 2 - margin;
        
        const omega = (d.r > 0) ? d.v / d.r : 0;
        const angle = (omega * App.currentTime) % (Math.PI * 2);

        const px = cx + visualR * Math.cos(angle);
        const py = cy + visualR * Math.sin(angle);

        // Traiettoria
        ctx.strokeStyle = "rgba(150,150,150,0.3)"; ctx.setLineDash([5,5]);
        ctx.beginPath(); ctx.arc(cx, cy, visualR, 0, Math.PI*2); ctx.stroke(); ctx.setLineDash([]);
        
        // Raggio
        ctx.strokeStyle = textCol; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, py); ctx.stroke();
        ctx.fillStyle = textCol; ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI*2); ctx.fill();

        // --- BARRA DI SCALA (Alto a Destra) ---
        if(!isGhost) {
            const barY = 50;
            const barRight = w - 40;
            const barLeft = barRight - visualR;
            
            ctx.strokeStyle = textCol; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(barLeft, barY); ctx.lineTo(barRight, barY); ctx.stroke();
            
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(barLeft, barY-5); ctx.lineTo(barLeft, barY+5); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(barRight, barY-5); ctx.lineTo(barRight, barY+5); ctx.stroke();
            
            // TESTO ARROTONDATO
            ctx.fillStyle = textCol; ctx.textAlign = "center"; ctx.font = "bold 14px Inter";
            ctx.fillText(`r = ${Number(d.r).toFixed(2)} m`, (barLeft + barRight)/2, barY - 10);
        }

        // Punto
        ctx.fillStyle = "#64748b";
        ctx.beginPath(); ctx.arc(px, py, 12, 0, Math.PI*2); ctx.fill();

        if(!isGhost) {
            const arrowLen = 50;
            // v (Verde)
            drawArrow(ctx, px, py, px - Math.sin(angle)*arrowLen, py + Math.cos(angle)*arrowLen, "#10b981");
            ctx.fillStyle = "#10b981"; 
            ctx.fillText("v", px - Math.sin(angle)*(arrowLen+15), py + Math.cos(angle)*(arrowLen+15));

            // ac (Arancio)
            drawArrow(ctx, px, py, px - Math.cos(angle)*arrowLen, py - Math.sin(angle)*arrowLen, "#f59e0b");
            ctx.fillStyle = "#f59e0b"; 
            ctx.fillText("ac", px - Math.cos(angle)*(arrowLen-15), py - Math.sin(angle)*(arrowLen-15));
        }
    }
// ---------------------------------------------------------
// Q. LEVA (Layout Corretto in Alto)
// ---------------------------------------------------------
else if(type === 'leva') {
        const cx = w / 2;
        // Abbassiamo un po' il fulcro per lasciare spazio in alto alle quote
        const cy = h / 2 + 80; 
        
        // --- SCALING AUTOMATICO ---
        const maxArm = Math.max(d.b1, d.b2);
        // La mezza barra occupa il 40% della larghezza schermo
        // Aggiungiamo un piccolo offset a maxArm per non avere divisioni per zero se b=0
        const pxScale = (w * 0.4) / Math.max(0.1, maxArm); 
        
        // Coordinate locali dei pesi rispetto al fulcro
        const x1Local = -d.b1 * pxScale;
        const x2Local = d.b2 * pxScale;
        
        // --- CALCOLO INCLINAZIONE (TILT) ---
        const M1 = d.F1 * d.b1;
        const M2 = d.F2 * d.b2;
        let tilt = 0;
        let isBalanced = false;
        
        // Tolleranza dell'1% per considerare l'equilibrio raggiunto
        if (Math.abs(M1 - M2) <= Math.max(M1, M2) * 0.01 + 0.001) { // +0.001 per gestire casi zero
            tilt = 0;
            isBalanced = true;
        } else {
            // Angolo proporzionale allo sbilanciamento (max ~15 gradi)
            const ratio = (M2 - M1) / Math.max(M1, M2); 
            tilt = Math.max(-0.25, Math.min(0.25, ratio)); 
        }

        // --- DISEGNO INFO IN ALTO (Area Sicura) ---
        if(!isGhost) {
            ctx.textAlign = "center";
            
            // 1. Stato Equilibrio (Testo grande in cima)
            ctx.font = "bold 18px Inter";
            if(isBalanced) {
                ctx.fillStyle = "#10b981"; // Verde
                ctx.fillText("✅ IN EQUILIBRIO", cx, 30);
            } else {
                ctx.fillStyle = "#ef4444"; // Rosso
                // Indica chi vince
                const winner = M1 > M2 ? "Vince Sinistra" : "Vince Destra";
                ctx.fillText(`❌ NON BILANCIATA (${winner})`, cx, 30);
            }

            // 2. Quote Bracci (Subito sotto lo stato)
            const quoteY = 60;
            ctx.strokeStyle = textCol; ctx.fillStyle = textCol; ctx.lineWidth = 1; ctx.font = "12px Inter";
            
            // Usiamo una funzione semplice per le quote orizzontali per evitare artefatti
            const drawTopDimension = (xStart, xEnd, y, text) => {
                ctx.beginPath(); ctx.moveTo(xStart, y); ctx.lineTo(xEnd, y); ctx.stroke();
                // Stanghette
                ctx.beginPath(); ctx.moveTo(xStart, y-5); ctx.lineTo(xStart, y+5); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(xEnd, y-5); ctx.lineTo(xEnd, y+5); ctx.stroke();
                // Testo
                ctx.fillText(text, (xStart+xEnd)/2, y - 8);
            };

            // Disegna quota b1 (da sinistra al centro)
            drawTopDimension(cx - d.b1*pxScale, cx, quoteY, `b1 = ${d.b1} m`);
            // Disegna quota b2 (dal centro a destra)
            drawTopDimension(cx, cx + d.b2*pxScale, quoteY + 25, `b2 = ${d.b2} m`);
        }

        // --- DISEGNO LEVA ROTANTE ---
        ctx.save();
        ctx.translate(cx, cy); // Sposta origine sul fulcro
        ctx.rotate(tilt);      // Ruota tutto

        // 3. Barra
        const barLen = maxArm * pxScale + 25; // Lunghezza visiva barra
        ctx.strokeStyle = isBalanced ? "#10b981" : (isDark ? "#94a3b8" : "#475569");
        ctx.lineWidth = 12;
        ctx.lineCap = "round";
        ctx.beginPath(); 
        ctx.moveTo(-barLen, 0); ctx.lineTo(barLen, 0); 
        ctx.stroke();

        // Funzione helper per disegnare un peso
        const drawWeight = (xLoc, force, color, label) => {
            const size = 25 + Math.log10(Math.max(1, force)) * 8; // Dimensione logaritmica
            const yPos = -size/2 - 6; // Appoggiato sulla barra

            // Blocco
            ctx.fillStyle = color;
            ctx.fillRect(xLoc - size/2, yPos - size/2, size, size);
            // Bordo per definizione
            ctx.strokeStyle = isDark ? "rgba(255,255,255,0.3)" : "rgba(0,0,0,0.2)";
            ctx.lineWidth = 2;
            ctx.strokeRect(xLoc - size/2, yPos - size/2, size, size);
            
            if(!isGhost) {
                // Vettore Forza (spinge giù)
                drawArrow(ctx, xLoc, 0, xLoc, 50, color);
                // Etichetta (semplice, sopra il blocco nel sistema ruotato)
                ctx.fillStyle = textCol; ctx.textAlign = "center"; ctx.font = "bold 12px Inter";
                ctx.fillText(label, xLoc, yPos - size/2 - 10);
                ctx.font = "10px Inter";
                ctx.fillText(`${force.toFixed(0)}N`, xLoc, yPos - size/2 - 22);
            }
        };

        // 4. Peso 1 (Sinistra - Blu)
        drawWeight(x1Local, d.F1, "#3b82f6", "F1");

        // 5. Peso 2 (Destra - Rosso)
        drawWeight(x2Local, d.F2, "#ef4444", "F2");

        ctx.restore(); // Fine rotazione

        // 6. Fulcro (Triangolo fisso a terra)
        ctx.fillStyle = isDark ? "#475569" : "#64748b";
        ctx.beginPath();
        ctx.moveTo(cx, cy + 6); // Punta leggermente sotto il centro di rotazione
        ctx.lineTo(cx - 20, cy + 40);
        ctx.lineTo(cx + 20, cy + 40);
        ctx.closePath();
        ctx.fill();
    }
// ---------------------------------------------------------
    // R. CALORIMETRIA (Fiamma Rossa sotto il Becher)
    // ---------------------------------------------------------
    else if(type === 'calorimetria') {
        const cx = w / 2;
        const groundY = h - 80; // Piano d'appoggio
        
        const becherW = 120;
        const becherX = cx - becherW/2;
        // Fondo del becher alzato
        const becherBaseY = groundY - 70; 
        
        const liquidH = Math.min(140, Math.max(20, d.m * 30));

        // 1. Treppiede (Supporto)
        ctx.strokeStyle = isDark ? "#94a3b8" : "#64748b"; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(becherX, groundY); ctx.lineTo(becherX + 20, becherBaseY); 
        ctx.moveTo(becherX + becherW, groundY); ctx.lineTo(becherX + becherW - 20, becherBaseY); 
        ctx.moveTo(becherX - 10, becherBaseY); ctx.lineTo(becherX + becherW + 10, becherBaseY); 
        ctx.stroke();

        // 2. Bruciatore e Fiamma (Sotto)
        if (d.Q > 0) {
            const nozzleY = groundY - 25; // Punto uscita gas
            
            // Base bruciatore
            ctx.fillStyle = "#475569";
            ctx.fillRect(cx - 15, groundY - 5, 30, 5);
            ctx.fillRect(cx - 6, nozzleY, 12, 25);

            // --- FIAMMA ROSSA ---
            const flicker = Math.sin(App.currentTime * 25) * 2;
            // Altezza desiderata in base al calore
            let flameH = 30 + Math.log10(d.Q) * 10 + flicker;
            
            // VINCOLO DI ALTEZZA: Non superare il fondo del becher
            // Spazio disponibile tra ugello e fondo becher (meno un piccolo gap di 5px)
            const maxFlameH = nozzleY - becherBaseY - 5;
            flameH = Math.min(maxFlameH, flameH); // Taglia la fiamma se troppo alta
            
            // Parte Esterna (Rosso/Arancio vivo)
            ctx.fillStyle = "rgba(255, 69, 0, 0.8)"; 
            ctx.beginPath();
            ctx.moveTo(cx - 10, nozzleY);
            ctx.quadraticCurveTo(cx - 15, nozzleY - flameH * 0.6, cx, nozzleY - flameH);
            ctx.quadraticCurveTo(cx + 15, nozzleY - flameH * 0.6, cx + 10, nozzleY);
            ctx.fill();

            // Parte Interna (Giallo caldo)
            ctx.fillStyle = "rgba(255, 215, 0, 0.9)"; 
            ctx.beginPath();
            ctx.moveTo(cx - 5, nozzleY);
            ctx.quadraticCurveTo(cx - 7, nozzleY - flameH * 0.5, cx, nozzleY - flameH * 0.8);
            ctx.quadraticCurveTo(cx + 7, nozzleY - flameH * 0.5, cx + 5, nozzleY);
            ctx.fill();
            
            if(!isGhost) {
                ctx.fillStyle = "#ef4444"; ctx.textAlign = "center"; ctx.font = "bold 14px Inter";
                ctx.fillText(`Q = ${(d.Q/1000).toFixed(1)} kJ`, cx, h - 30);
            }
        }

        // 3. Liquido
        // Colore dinamico: Blu -> Viola -> Rosso
        const tempRatio = Math.max(0, Math.min(1, d.dT / 100));
        const r = Math.round(0 + tempRatio * 255);
        const g = Math.round(100 - tempRatio * 120); 
        const b = Math.round(255 - tempRatio * 255);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.75)`;
        ctx.fillRect(becherX, becherBaseY - liquidH, becherW, liquidH);
        
        // 4. Becher (Vetro)
        ctx.strokeStyle = isDark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.4)"; ctx.lineWidth = 2;
        ctx.strokeRect(becherX, becherBaseY - 150, becherW, 150);

        // 5. Termometro
        const thermoX = becherX + becherW - 25;
        ctx.fillStyle = "#e2e8f0"; ctx.fillRect(thermoX - 3, becherBaseY - 160, 6, 150); 
        ctx.fillStyle = "#ef4444"; ctx.beginPath(); ctx.arc(thermoX, becherBaseY - 10, 6, 0, Math.PI*2); ctx.fill();
        const mercH = Math.min(130, Math.max(10, d.dT * 1.3));
        ctx.fillRect(thermoX - 1.5, becherBaseY - 10 - mercH, 3, mercH);
        
        ctx.fillStyle = textCol; ctx.font = "bold 12px Inter"; ctx.textAlign = "left";
        ctx.fillText(`${d.dT.toFixed(1)}°C`, thermoX + 10, becherBaseY - 10 - mercH);
    }
// ---------------------------------------------------------
    // S. CONTINUITÀ (Tubo e Velocità)
    // ---------------------------------------------------------
    else if(type === 'continuita') {
        const cx = w / 2;
        const cy = h / 2; // Centrato perfettamente
        
        // --- GEOMETRIA DEL TUBO ---
        const xStart = 40;
        const xEnd = w - 40;
        const totalLen = xEnd - xStart;
        
        // Punti chiave lungo l'asse X
        const xConvergeStart = xStart + totalLen * 0.4; // Fine tratto largo
        const xNarrowStart = xConvergeStart + totalLen * 0.2; // Inizio tratto stretto
        
        // SCALING VERTICALE
        const maxVisualH = 160; 
        const maxD = Math.max(d.d1, d.d2, 0.01); 
        const pxScale = maxVisualH / maxD;

        const h1 = Math.max(10, d.d1 * pxScale); 
        const h2 = Math.max(10, d.d2 * pxScale);
        
        const top1 = cy - h1/2, bot1 = cy + h1/2;
        const top2 = cy - h2/2, bot2 = cy + h2/2;
        
        const mx1 = (xStart + xConvergeStart) / 2; 
        const mx2 = (xNarrowStart + xEnd) / 2;     

        // 1. DISEGNO TUBO
        ctx.fillStyle = "rgba(59, 130, 246, 0.15)";
        ctx.beginPath();
        ctx.moveTo(xStart, top1); ctx.lineTo(xConvergeStart, top1); 
        ctx.lineTo(xNarrowStart, top2); ctx.lineTo(xEnd, top2);           
        ctx.lineTo(xEnd, bot2); ctx.lineTo(xNarrowStart, bot2);
        ctx.lineTo(xConvergeStart, bot1); ctx.lineTo(xStart, bot1);
        ctx.closePath();
        ctx.fill();
        
        ctx.strokeStyle = textCol; ctx.lineWidth = 3; ctx.lineJoin = "round";
        ctx.beginPath(); ctx.moveTo(xStart, top1); ctx.lineTo(xConvergeStart, top1); ctx.lineTo(xNarrowStart, top2); ctx.lineTo(xEnd, top2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(xStart, bot1); ctx.lineTo(xConvergeStart, bot1); ctx.lineTo(xNarrowStart, bot2); ctx.lineTo(xEnd, bot2); ctx.stroke();

        // 2. VETTORI VELOCITÀ
        if(!isGhost) {
            // Scaling frecce: v1 occupa circa 60px
            const vScale = 60 / Math.max(0.1, d.v1);
            
            // Vettore v1 (Ingresso)
            const len1 = Math.min(xConvergeStart - xStart - 20, d.v1 * vScale);
            drawArrow(ctx, mx1 - len1/2, cy, mx1 + len1/2, cy, "#3b82f6", 4);
            ctx.fillStyle = "#3b82f6"; ctx.textAlign = "center"; ctx.font = "bold 14px Inter";
            ctx.fillText(`v1 = ${d.v1} m/s`, mx1, cy - 10);

            // Vettore v2 (Uscita)
            // Clampiamo la lunghezza per non uscire dallo schermo se v2 diventa enorme
            const len2 = Math.min(xEnd - xNarrowStart - 20, d.v2 * vScale);
            // Colore cambia se accelera molto
            const speedColor = d.v2 > d.v1 * 2 ? "#ef4444" : (d.v2 > d.v1 ? "#f59e0b" : "#3b82f6"); 
            
            drawArrow(ctx, mx2 - len2/2, cy, mx2 + len2/2, cy, speedColor, 4);
            ctx.fillStyle = speedColor;
            ctx.fillText(`v2 = ${d.v2.toFixed(2)} m/s`, mx2, cy - 10);
        }

        // 3. INFO GEOMETRIA
        if(!isGhost) {
            ctx.fillStyle = isDark ? "#94a3b8" : "#64748b"; ctx.textAlign = "center"; ctx.font = "12px Inter";
            // Diametri sotto
            ctx.fillText(`d1 = ${d.d1}m`, mx1, bot1 + 20);
            ctx.fillText(`d2 = ${d.d2}m`, mx2, bot2 + 20);
            
            // Linee tratteggiate per evidenziare le sezioni
            ctx.strokeStyle = "rgba(150,150,150,0.5)"; ctx.lineWidth = 1; ctx.setLineDash([4,4]);
            
            // Sezione 1
            ctx.beginPath(); ctx.moveTo(mx1, top1); ctx.lineTo(mx1, bot1); ctx.stroke();
            // Sezione 2
            ctx.beginPath(); ctx.moveTo(mx2, top2); ctx.lineTo(mx2, bot2); ctx.stroke();
            ctx.setLineDash([]);
        }
    }

// ---------------------------------------------------------
    // T. LORENTZ (Slow Motion + Scala Fissa)
    // ---------------------------------------------------------
    else if(type === 'lorentz') {
        const cx = w / 2, cy = h / 2;
        
        // --- 1. DEFINIZIONE SCATOLA CAMPO (Fissa sullo schermo) ---
        const fieldW = w * 0.6; 
        const fieldH = h * 0.6;
        const fieldX1 = cx - fieldW / 2;
        const fieldX2 = cx + fieldW / 2;
        const fieldY1 = cy - fieldH / 2;
        const fieldY2 = cy + fieldH / 2;
        
        // --- 2. CALCOLO SCALA (pxPerMeter) ---
        // Logica: Vogliamo vedere bene la curvatura.
        // Se r è piccolo (< fieldW/2), adattiamo la scala per vederlo tutto.
        // Se r è grande, fissiamo una scala massima per vedere almeno un arco.
        
        let pxPerMeter = 100; // Valore base
        const maxVisualR = Math.min(fieldW, fieldH) * 0.45; // Raggio ideale visivo
        
        if (d.r > 0) {
            // Se il raggio reale è tale da stare nello schermo, usiamo quello
            // Se è enorme, clampiamo lo zoom out per non far sparire tutto
            // Se è minuscolo, zoomiamo in
            pxPerMeter = maxVisualR / d.r;
            
            // LIMITI DI SCALA: 
            // Non permettiamo di zoomare troppo fuori (altrimenti non si vede nulla)
            // Ne troppo dentro.
            pxPerMeter = Math.max(10, Math.min(5000, pxPerMeter));
        }
        
        const rPx = d.r * pxPerMeter; // Raggio in pixel
        
        // --- 3. DISEGNO CAMPO MAGNETICO (Sempre visibile) ---
        // Sfondo
        ctx.fillStyle = isDark ? "rgba(30, 41, 59, 0.5)" : "rgba(226, 232, 240, 0.5)";
        ctx.fillRect(fieldX1, fieldY1, fieldW, fieldH);
        ctx.strokeStyle = textCol; ctx.lineWidth = 2; 
        ctx.strokeRect(fieldX1, fieldY1, fieldW, fieldH);

        // Pattern Simboli (Clip area)
        ctx.save();
        ctx.beginPath(); ctx.rect(fieldX1, fieldY1, fieldW, fieldH); ctx.clip();
        ctx.fillStyle = isDark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.15)";
        ctx.font = "18px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        const symbol = d.B >= 0 ? "•" : "×"; 
        const spacing = 40;
        for(let gx = fieldX1 + 20; gx < fieldX2; gx += spacing) {
            for(let gy = fieldY1 + 20; gy < fieldY2; gy += spacing) {
                ctx.fillText(symbol, gx, gy);
            }
        }
        ctx.restore();

        // Label Campo
        if(!isGhost) {
            ctx.fillStyle = textCol; ctx.font = "bold 12px Inter"; ctx.textAlign = "left";
            ctx.fillText(`Campo B = ${d.B} T`, fieldX1, fieldY1 - 10);
        }

        // --- 4. CALCOLO TRAIETTORIA ---
        const startX = 20; 
        const startY = cy; 
        const path = []; 
        
        // A) Tratto Dritto (fino all'ingresso)
        path.push({x: startX, y: startY, inField: false, angle: 0});
        path.push({x: fieldX1, y: startY, inField: false, angle: 0});
        
        // B) Tratto Curvo (dentro il campo)
        const isClockwise = (d.q * d.B) > 0;
        const rotDir = isClockwise ? 1 : -1;
        const rotCx = fieldX1;
        const rotCy = isClockwise ? startY + rPx : startY - rPx;
        const startAngle = isClockwise ? -Math.PI/2 : Math.PI/2;
        
        let currentAngle = startAngle;
        let pX = fieldX1, pY = startY;
        const steps = 300; // Alta risoluzione
        const dTheta = (Math.PI / steps) * rotDir; // Step angolare piccolo
        
        // Simuliamo la curva passo passo
        for(let i=0; i<steps*4; i++) { // Max 2 giri
            currentAngle += dTheta;
            pX = rotCx + rPx * Math.cos(currentAngle);
            pY = rotCy + rPx * Math.sin(currentAngle);
            const tanAngle = currentAngle + (isClockwise ? Math.PI/2 : -Math.PI/2);
            
            // Controllo uscita dal box
            if (pX > fieldX2 || pX < fieldX1 || pY < fieldY1 || pY > fieldY2) {
                path.push({x: pX, y: pY, inField: true, angle: tanAngle});
                break; // Uscita!
            }
            path.push({x: pX, y: pY, inField: true, angle: tanAngle});
        }
        
        // C) Tratto Finale (Uscita dritta)
        const lastP = path[path.length-1];
        const exitLen = w; 
        const endX = lastP.x + Math.cos(lastP.angle) * exitLen;
        const endY = lastP.y + Math.sin(lastP.angle) * exitLen;
        path.push({x: endX, y: endY, inField: false, angle: lastP.angle});

        // --- 5. ANIMAZIONE LENTA ---
        // Lunghezza percorso
        let totalPathLen = 0;
        for(let i=0; i<path.length-1; i++) {
            totalPathLen += Math.hypot(path[i+1].x - path[i].x, path[i+1].y - path[i].y);
        }
        
        const speedPx = 2.5; // RALLENTATO (era 5)
        const activeFrames = totalPathLen / speedPx;
        const pauseFrames = 100; // Pausa finale
        const cycleFrames = activeFrames + pauseFrames;
        
        const currentFrame = (App.currentTime * 60) % cycleFrames;
        const travelDist = Math.min(currentFrame * speedPx, totalPathLen);
        const isFrozen = travelDist >= totalPathLen;

        // Interpolazione posizione
        let curP = path[0];
        let distAccum = 0;
        let curInField = false;

        for(let i=0; i<path.length-1; i++) {
            const p1 = path[i];
            const p2 = path[i+1];
            const segLen = Math.hypot(p2.x - p1.x, p2.y - p1.y);
            if (distAccum + segLen >= travelDist) {
                const t = (travelDist - distAccum) / segLen;
                curP = {
                    x: p1.x + (p2.x - p1.x) * t,
                    y: p1.y + (p2.y - p1.y) * t,
                    angle: p1.angle
                };
                curInField = p1.inField;
                break;
            }
            distAccum += segLen;
        }
        if (isFrozen) { // Forza fine
            const lp = path[path.length-1];
            curP = {x:lp.x, y:lp.y, angle:lp.angle};
            curInField = false;
        }

        // --- 6. RENDER ---
        
        // Scia completa
        ctx.beginPath();
        ctx.strokeStyle = d.q > 0 ? "rgba(239, 68, 68, 0.3)" : "rgba(59, 130, 246, 0.3)";
        ctx.lineWidth = 3; ctx.setLineDash([5,5]);
        ctx.moveTo(path[0].x, path[0].y);
        for(let p of path) ctx.lineTo(p.x, p.y);
        ctx.stroke(); ctx.setLineDash([]);

        // Cannone
        ctx.fillStyle = isDark ? "#475569" : "#cbd5e1";
        ctx.fillRect(startX - 20, startY - 10, 20, 20);

        // Particella
        const pColor = d.q > 0 ? "#ef4444" : "#3b82f6";
        ctx.shadowBlur = 10; ctx.shadowColor = pColor;
        ctx.fillStyle = pColor;
        ctx.beginPath(); ctx.arc(curP.x, curP.y, 8, 0, Math.PI*2); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = "white"; ctx.font = "bold 12px Inter"; ctx.textAlign = "center";
        ctx.fillText(d.q > 0 ? "+" : (d.q < 0 ? "-" : "n"), curP.x, curP.y + 4);

        if(!isGhost) {
            // Helper etichette
            const drawLabel = (txt, x, y, col) => {
                ctx.font = "bold 11px Inter";
                const wT = ctx.measureText(txt).width;
                ctx.fillStyle = isDark ? "rgba(0,0,0,0.7)" : "rgba(255,255,255,0.8)";
                ctx.fillRect(x - wT/2 - 2, y - 8, wT + 4, 16);
                ctx.fillStyle = col; ctx.textAlign = "center"; ctx.textBaseline = "middle";
                ctx.fillText(txt, x, y);
            };

            const arrowLen = 40;
            // Vett. Velocità (Verde)
            const vx = Math.cos(curP.angle) * arrowLen;
            const vy = Math.sin(curP.angle) * arrowLen;
            drawArrow(ctx, curP.x, curP.y, curP.x + vx, curP.y + vy, "#10b981", 3);
            drawLabel("v", curP.x + vx*1.2, curP.y + vy*1.2, "#10b981");

            // Vett. Forza (Arancio) - Solo se in campo e non finita
            if (curInField && d.B !== 0 && d.q !== 0 && !isFrozen) {
                const fxDir = Math.cos(curP.angle + Math.PI/2 * rotDir);
                const fyDir = Math.sin(curP.angle + Math.PI/2 * rotDir);
                drawArrow(ctx, curP.x, curP.y, curP.x + fxDir*arrowLen, curP.y + fyDir*arrowLen, "#f59e0b", 3);
                drawLabel("F_L", curP.x + fxDir*arrowLen*1.2, curP.y + fyDir*arrowLen*1.2, "#f59e0b");
            }

            // --- BARRA SCALA (Alto a Destra) ---
            const barY = 40;
            const barRight = w - 40;
            
            // Calcoliamo una barra "bella" (es. 100px) e vediamo quanti metri sono
            const scaleBarPx = 100; 
            const metersInBar = scaleBarPx / pxPerMeter; // Metri rappresentati
            
            // Formattiamo il testo (es. 0.50 m o 1.20 m)
            const labelScale = metersInBar < 0.1 ? 
                `${(metersInBar*1000).toFixed(0)} mm` : 
                (metersInBar < 1 ? `${(metersInBar*100).toFixed(0)} cm` : `${metersInBar.toFixed(2)} m`);

            const barLeft = barRight - scaleBarPx;
            
            ctx.strokeStyle = textCol; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(barLeft, barY); ctx.lineTo(barRight, barY); ctx.stroke();
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(barLeft, barY-4); ctx.lineTo(barLeft, barY+4); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(barRight, barY-4); ctx.lineTo(barRight, barY+4); ctx.stroke();
            
            ctx.fillStyle = textCol; ctx.textAlign = "center"; ctx.font = "bold 12px Inter";
            ctx.fillText(labelScale, (barLeft + barRight)/2, barY - 8);

            // Raggio (Centro)
            ctx.font = "bold 16px Inter"; ctx.fillStyle = pColor;
            ctx.fillText(`r = ${d.r.toFixed(3)} m`, cx, 40);
        }
    }
    // ---------------------------------------------------------
    // U. PARALLELOGRAMMA (Somma Vettoriale)
    // ---------------------------------------------------------
    else if(type === 'parallelogramma') {
        const cx = w / 2, cy = h / 2;
        
        // --- SMART SCALING ---
        // Dobbiamo far stare la figura intera (v1, v2 e R) nello schermo.
        // Calcoliamo la bounding box teorica dei vettori
        const rad = d.ang * (Math.PI / 180);
        // Coordinate punta v1 (assumiamo orizzontale per semplicità di disegno iniziale)
        // Oppure meglio: centrare la figura geometrica?
        // Teniamo l'origine (coda comune) fissa al centro o spostata?
        // Facciamo partire i vettori da cx, cy.
        
        // Calcolo componenti
        // v1 lungo asse X
        const v1x = d.v1, v1y = 0;
        // v2 all'angolo theta
        const v2x = d.v2 * Math.cos(rad);
        const v2y = -d.v2 * Math.sin(rad); // Y invertita in canvas
        // R (Somma)
        const Rx = v1x + v2x;
        const Ry = v1y + v2y;
        
        // Troviamo il raggio massimo dal centro per scalare
        const maxDist = Math.max(d.v1, d.v2, Math.sqrt(Rx*Rx + Ry*Ry));
        
        // Scala: il vettore più lungo occupa il 40% dello schermo (raggio)
        const targetRadius = Math.min(w, h) * 0.35;
        const pxScale = maxDist > 0 ? targetRadius / maxDist : 50;
        
        // Origine visiva (un po' a sinistra e in basso se tutti positivi, per centrare la figura)
        // Calcoliamo il centroide della figura (0,0), (v1), (v2), (R)
        const centerFigX = (0 + v1x + v2x + Rx) / 4;
        const centerFigY = (0 + v1y + v2y + Ry) / 4;
        
        const originX = cx - centerFigX * pxScale;
        const originY = cy - centerFigY * pxScale;

        // Punti finali in pixel
        const p1x = originX + v1x * pxScale;
        const p1y = originY + v1y * pxScale;
        
        const p2x = originX + v2x * pxScale;
        const p2y = originY + v2y * pxScale;
        
        const pRx = originX + Rx * pxScale;
        const pRy = originY + Ry * pxScale;

        // 1. Griglia / Assi (Leggeri)
        ctx.strokeStyle = isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)";
        ctx.beginPath(); ctx.moveTo(originX - w, originY); ctx.lineTo(originX + w, originY); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(originX, originY - h); ctx.lineTo(originX, originY + h); ctx.stroke();

        // 2. Parallelogramma (Linee tratteggiate)
        ctx.strokeStyle = isDark ? "rgba(255,255,255,0.4)" : "rgba(0,0,0,0.4)";
        ctx.setLineDash([5,5]); ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p1x, p1y); ctx.lineTo(pRx, pRy); // Parallela a v2
        ctx.moveTo(p2x, p2y); ctx.lineTo(pRx, pRy); // Parallela a v1
        ctx.stroke(); ctx.setLineDash([]);

        // 3. Vettore 1 (Blu)
        drawArrow(ctx, originX, originY, p1x, p1y, "#3b82f6", 3);
        // Label v1
        ctx.fillStyle = "#3b82f6"; ctx.font = "bold 14px Inter"; 
        ctx.fillText("v1", (originX+p1x)/2, (originY+p1y)/2 + 15);

        // 4. Vettore 2 (Blu)
        drawArrow(ctx, originX, originY, p2x, p2y, "#3b82f6", 3);
        // Label v2
        ctx.fillStyle = "#3b82f6"; 
        ctx.fillText("v2", (originX+p2x)/2 - 10, (originY+p2y)/2 - 10);

        // 5. Risultante (Rosso)
        if(!isGhost) {
            // Animazione: Il vettore cresce? O è fisso? Fisso è meglio per lettura.
            drawArrow(ctx, originX, originY, pRx, pRy, "#ef4444", 4);
            // Label R
            drawModernLabel(ctx, `R = ${d.R.toFixed(2)}`, pRx + 10, pRy, "#ef4444");
        }
        
        // 6. Arco Angolo
        if(maxDist > 0) {
            const arcR = 40;
            ctx.strokeStyle = textCol; ctx.lineWidth = 1;
            ctx.beginPath();
            // Disegna arco da 0 a -theta (perché Y è invertita)
            // atan2 di v2 è -theta in coordinate canvas
            const endAngle = Math.atan2(p2y - originY, p2x - originX);
            const startAngle = Math.atan2(p1y - originY, p1x - originX); // Dovrebbe essere 0
            
            ctx.arc(originX, originY, arcR, startAngle, endAngle, true); // True = antiorario (canvas Y down)
            ctx.stroke();
            
            ctx.fillStyle = textCol; ctx.font = "12px Inter";
            // Posizione testo angolo
            const midAng = (startAngle + endAngle) / 2;
            const textX = originX + (arcR + 15) * Math.cos(midAng);
            const textY = originY + (arcR + 15) * Math.sin(midAng);
            ctx.fillText(`${d.ang.toFixed(0)}°`, textX, textY);
        }

        // Funzione helper locale per label
        function drawModernLabel(c, txt, x, y, col) {
            c.font = "bold 12px Inter";
            const tm = c.measureText(txt);
            c.fillStyle = isDark ? "rgba(0,0,0,0.7)" : "rgba(255,255,255,0.8)";
            c.fillRect(x - 2, y - 10, tm.width + 4, 14);
            c.fillStyle = col; c.textAlign = "left";
            c.fillText(txt, x, y);
        }
    }
// ---------------------------------------------------------
    // V. RELATIVITÀ (Dilatazione Temporale Animata)
    // ---------------------------------------------------------
    else if(type === 'relativita') {
        const cx = w / 2, cy = h / 2;
        
        // Sfondo stellato (statico o scorrimento lento parallasse)
        ctx.fillStyle = isDark ? "#0f172a" : "#1e293b";
        ctx.fillRect(0, 0, w, h);
        
        // Stelle
        ctx.fillStyle = "white";
        // Usiamo il tempo per muovere le stelle se v > 0
        const starSpeed = d.v_perc * 0.2; 
        const starOffset = (App.currentTime * 100 * starSpeed) % w;
        
        // Disegna stelle random (fisse rispetto all'offset)
        // Per semplicità, ne disegniamo alcune fisse calcolate al volo
        for(let i=0; i<30; i++) {
            const sx = (i * 37 + w - starOffset) % w;
            const sy = (i * 23) % h;
            const size = (i % 3) + 1;
            ctx.beginPath(); ctx.arc(sx, sy, size, 0, Math.PI*2); ctx.fill();
        }

        // --- 1. OROLOGIO TERRA (Fermo in basso) ---
        const clockR = 30;
        const clockY = h - 60;
        const clockX_Earth = w * 0.2; // A sinistra
        
        drawClock(ctx, clockX_Earth, clockY, clockR, "#10b981", App.currentTime, "Terra (t)");
        
        // Etichetta Terra
        ctx.fillStyle = "#10b981"; ctx.font = "bold 14px Inter"; ctx.textAlign = "center";
        ctx.fillText(`t = ${(App.currentTime).toFixed(1)}s (Simulato)`, clockX_Earth, clockY + clockR + 20);

        // --- 2. ASTRONAVE (In movimento) ---
        // Se v=0 sta ferma, se v=c viaggia veloce
        // Animiamo la posizione X
        const shipSpeedPx = d.v_perc * 0.05; // Pixel per frame
        const shipX = (App.currentTime * 60 * shipSpeedPx) % (w + 200) - 100;
        const shipY = cy - 20;

        // Disegno Astronave (Stilizzata)
        ctx.save();
        ctx.translate(shipX, shipY);
        
        // Corpo
        ctx.fillStyle = "#e2e8f0";
        ctx.beginPath();
        ctx.moveTo(40, 0); ctx.lineTo(-30, 20); ctx.lineTo(-30, -20); ctx.fill();
        // Motore (Fuoco)
        if(d.v_perc > 0) {
            ctx.fillStyle = "#f59e0b";
            ctx.beginPath(); ctx.moveTo(-30, 10); ctx.lineTo(-50 - Math.random()*10, 0); ctx.lineTo(-30, -10); ctx.fill();
        }
        
        // --- 3. OROLOGIO ASTRONAVE (A bordo) ---
        // Questo gira più LENTO.
        // Fattore: 1 / gamma.
        // Se gamma = 2, questo gira a metà velocità rispetto alla terra.
        const shipTime = App.currentTime / d.gamma; 
        
        drawClock(ctx, 0, 0, 25, "#3b82f6", shipTime, "");
        
        ctx.restore();

        // Label Astronave (In alto che segue o fissa?)
        // Meglio fissa in alto per leggere il valore
        const clockX_Ship_Info = w * 0.8;
        // Ripetiamo l'orologio dell'astronave fisso in alto a destra per confronto facile
        drawClock(ctx, clockX_Ship_Info, clockY, clockR, "#3b82f6", shipTime, "Nave (t0)");
        
        ctx.fillStyle = "#3b82f6"; ctx.font = "bold 14px Inter"; ctx.textAlign = "center";
        ctx.fillText(`t0 = ${(shipTime).toFixed(1)}s`, clockX_Ship_Info, clockY + clockR + 20);
        
        // Info Gamma centrale
        ctx.fillStyle = "white"; ctx.font = "bold 16px Inter";
        ctx.fillText(`v = ${d.v_perc}% c  →  γ = ${d.gamma.toFixed(2)}`, w/2, 40);
        
        if (d.gamma > 5) {
             ctx.font = "12px Inter"; ctx.fillStyle = "#f59e0b";
             ctx.fillText("Tempo quasi fermo!", w/2, 60);
        }

        // Funzione Helper Orologio
        function drawClock(c, x, y, r, color, timeVal, label) {
            // Quadrante
            c.fillStyle = isDark ? "rgba(0,0,0,0.5)" : "rgba(255,255,255,0.8)";
            c.beginPath(); c.arc(x, y, r, 0, Math.PI*2); c.fill();
            c.strokeStyle = color; c.lineWidth = 3; c.stroke();
            
            // Tacche
            c.strokeStyle = isDark ? "#cbd5e1" : "#475569"; c.lineWidth = 1;
            for(let i=0; i<12; i++) {
                const ang = (i * Math.PI) / 6;
                c.beginPath(); 
                c.moveTo(x + Math.cos(ang)*(r-5), y + Math.sin(ang)*(r-5));
                c.lineTo(x + Math.cos(ang)*r, y + Math.sin(ang)*r);
                c.stroke();
            }

            // Lancetta (Veloce - Secondi simulati)
            // 1 giro = 60 secondi? No, facciamolo girare veloce per vedere l'effetto: 1 giro = 2 secondi reali
            const handAngle = (timeVal % 2) * Math.PI; 
            
            c.strokeStyle = color; c.lineWidth = 2; c.lineCap = "round";
            c.beginPath(); c.moveTo(x, y); 
            c.lineTo(x + Math.cos(handAngle - Math.PI/2)*(r-5), y + Math.sin(handAngle - Math.PI/2)*(r-5));
            c.stroke();
            
            // Perno
            c.fillStyle = color; c.beginPath(); c.arc(x, y, 3, 0, Math.PI*2); c.fill();
            
            // Label interna
            if(label) {
                c.fillStyle = "white"; c.font = "10px Inter"; c.textAlign = "center";
                c.fillText(label, x, y - r - 8);
            }
        }
    }
}

/* =========================================
   5. EXTRAS
   ========================================= */

function toggleCharts(){
    const w = document.getElementById('charts-wrapper'); 
    const isVisible = w.style.display !== 'none';
    const btn = document.getElementById('btn-toggle-charts');

    if(!isVisible){ 
        w.style.display='block'; 
        btn.innerText='Nascondi Grafici'; 
        drawAllCharts(); 
    } else { 
        w.style.display='none'; 
        btn.innerText='Mostra Grafici'; 
    }
}

/* =========================================
   EXPORT SLIDE (PowerPoint Style) - FIX FORMULE
   ========================================= */
function exportPDF() {
    if(!window.jspdf || !window.html2canvas) { alert("Errore librerie."); return; }
    if(!App.problem) { alert("Seleziona un problema."); return; }

    const btn = document.getElementById('btn-export');
    const oldIcon = btn.innerHTML;
    btn.innerHTML = '<span class="material-icons-round spin">sync</span>';

    // 1. Prepara Grafici
    const chartsDiv = document.getElementById('charts-wrapper');
    const wasHidden = chartsDiv.style.display === 'none';
    if(wasHidden) { chartsDiv.style.display = 'block'; drawAllCharts(); }

    // 2. Cattura Immagini
    const simCanvas = document.getElementById('simulationCanvas');
    const simImg = simCanvas.toDataURL("image/png", 1.0);
    
    const chartCanvases = document.querySelectorAll('#charts-grid canvas');
    let chartsHTML = '';
    chartCanvases.forEach(c => {
        chartsHTML += `<div class="slide-chart"><img src="${c.toDataURL("image/png", 1.0)}"></div>`;
    });

    // 3. Dati Testuali
    const titolo = App.problem.titolo;
    const incVal = document.getElementById('select-incognita').value;
    const risultato = document.getElementById('result-display').innerText;
    // CLONA i passaggi per poterli pulire senza rompere il sito
    const passaggiClone = document.getElementById('steps-container').cloneNode(true);
    
    let inputsRows = '';
    App.problem.variabili.forEach(v => {
        if(v.id !== incVal) {
            const val = document.getElementById(`inp_${v.id}`).value;
            const unit = document.getElementById(`unit_${v.id}`) ? document.getElementById(`unit_${v.id}`).value : v.unit;
            inputsRows += `<tr><td><strong>${v.nome}</strong></td><td style="text-align:right; font-family:'JetBrains Mono'">${val} ${unit}</td></tr>`;
        }
    });

    // 4. Costruisci la Slide HTML
    const report = document.createElement('div');
    report.id = 'pdf-generator-container';
    report.innerHTML = `
        <div class="slide-header">
            <div class="slide-title">${titolo}</div>
            <div class="slide-meta">FisicaPro • Laboratorio Virtuale</div>
        </div>

        <div class="slide-grid">
            <div class="slide-col-visual">
                <div class="slide-sim-box"><img src="${simImg}"></div>
                <div class="slide-charts-row">${chartsHTML || '<div style="flex:1;background:#eee;">Nessun Grafico</div>'}</div>
            </div>

            <div class="slide-col-data">
                <div class="slide-result-box">
                    <div class="slide-res-label">Risultato Calcolato</div>
                    <div class="slide-res-value">${risultato}</div>
                </div>
                <div style="flex:1;">
                    <h4 style="margin-bottom:10px; color:#4f46e5; text-transform:uppercase; font-size:12px;">Dati Iniziali</h4>
                    <table class="slide-inputs-table">${inputsRows}</table>
                </div>
                <div style="flex:2; display:flex; flex-direction:column; overflow:hidden;">
                    <h4 style="margin-bottom:10px; color:#4f46e5; text-transform:uppercase; font-size:12px;">Svolgimento</h4>
                    <div class="slide-steps-container" id="pdf-steps-target">
                        </div>
                </div>
            </div>
        </div>
    `;

    document.body.appendChild(report);
    
    // Inseriamo il clone dei passaggi
    const target = report.querySelector('#pdf-steps-target');
    target.innerHTML = passaggiClone.innerHTML;

    // --- FIX FORMULE DOPPIE (IMPORTANTE) ---
    // MathJax crea un tag <mjx-assistive-mml> nascosto per l'accessibilità.
    // html2canvas lo vede e lo stampa sopra. Lo rimuoviamo brutalmente dal report temporaneo.
    const doubles = target.querySelectorAll('mjx-assistive-mml');
    doubles.forEach(el => el.remove());
    // ---------------------------------------

    // 5. Genera PDF
    setTimeout(() => {
        html2canvas(report, { scale: 2, useCORS: true }).then(canvas => {
            const imgData = canvas.toDataURL('image/jpeg', 0.95);
            const { jsPDF } = window.jspdf;
            const pdf = new jsPDF('l', 'mm', 'a4'); 
            const pdfW = pdf.internal.pageSize.getWidth();
            const pdfH = pdf.internal.pageSize.getHeight();
            
            pdf.addImage(imgData, 'JPEG', 0, 0, pdfW, pdfH);
            pdf.save(`Slide_${App.problem.id}.pdf`);

            document.body.removeChild(report);
            if(wasHidden) chartsDiv.style.display = 'none';
            btn.innerHTML = oldIcon;
        });
    }, 500);
}

function drawAllCharts() {
    const c = document.getElementById('charts-grid'); c.innerHTML='';
    if(!App.simData) return;
    const d = App.simData; const type = d.type;

    if(type === 'mru' || type === 'mua' || type === 'newton' || type === 'kinetic') {
        let dS=[], dV=[];
        for(let i=0; i<=100; i++){
            let t=(d.duration/100)*i;
            let s = (d.s0||0) + (d.v||d.v0||0)*t + 0.5*(d.a||0)*t*t;
            let v = (d.v||d.v0||0) + (d.a||0)*t;
            dS.push({x:t,y:s}); dV.push({x:t,y:v});
        }
        createChart(c, "Spazio-Tempo", "t [s]", "S [m]", dS, 1);
        createChart(c, "Velocità-Tempo", "t [s]", "v [m/s]", dV, 2);
    } 
    else if(type === 'hooke') {
        let data=[]; for(let i=0; i<=100; i++){ let xVal = (d.x/100)*i; data.push({x:xVal, y: d.k * xVal}); }
        createChart(c, "Forza Elastica", "x [m]", "F [N]", data, 1);
    }
    else if(type === 'ohm') {
        let data=[]; for(let i=0; i<=100; i++){ let iVal = (d.I/100)*i; data.push({x:iVal, y: d.R * iVal}); }
        createChart(c, "Caratteristica V-I", "I [A]", "V [V]", data, 1);
    }
    // ... dentro drawAllCharts ...

    else if(type === 'pendulum') {
        const T = d.T;
        const omega = (2 * Math.PI) / T;
        let dataTheta = [];
        let dataVel = [];
        
        // Disegniamo 2 periodi completi o 10 secondi
        const totalTime = Math.max(T * 2, 5); 
        
        for(let i=0; i<=100; i++){
            let t = (totalTime / 100) * i;
            // Angolo: cos(wt)
            let theta = 15 * Math.cos(omega * t); // 15 è l'ampiezza in gradi fittizia
            // Velocità: -sin(wt) (derivata del cos)
            let vel = -1 * Math.sin(omega * t); 
            
            dataTheta.push({x:t, y:theta});
            dataVel.push({x:t, y:vel});
        }
        
        createChart(c, "Angolo (Gradi)", "t [s]", "θ [°]", dataTheta, 1);
        createChart(c, "Velocità Angolare (Norm)", "t [s]", "ω", dataVel, 2);
    }
    // ... altri grafici ...
    else if(type === 'archimedes') {
        // Grafico a Barre: Peso vs Spinta Max
        const weight = d.rho_o * d.g * d.V;
        const maxBuoyancy = d.rho_f * d.g * d.V; // Spinta se fosse tutto immerso
        
        // Poiché i grafici canvas sono complessi per barre singole, usiamo il canvas
        // per disegnare due colonne semplici
        const div = document.createElement('div');
        div.className = 'chart-box';
        // Creiamo un mini-html dentro il box del grafico per le barre (più facile che disegnare col canvas)
        const maxVal = Math.max(weight, maxBuoyancy) * 1.2;
        const hW = (weight / maxVal) * 200;
        const hS = (maxBuoyancy / maxVal) * 200;
        
        div.innerHTML = `
            <div style="height:100%; display:flex; align-items:flex-end; justify-content:space-around; padding:20px; font-family:var(--font-main);">
                <div style="display:flex; flex-direction:column; align-items:center; width:60px;">
                    <div style="font-weight:bold; color:#ef4444; margin-bottom:5px;">${weight.toFixed(0)}N</div>
                    <div style="width:100%; height:${hW}px; background:#ef4444; border-radius:4px 4px 0 0; transition:height 1s;"></div>
                    <div style="margin-top:10px; font-size:12px; font-weight:bold;">Peso</div>
                </div>
                <div style="display:flex; flex-direction:column; align-items:center; width:60px;">
                    <div style="font-weight:bold; color:#10b981; margin-bottom:5px;">${maxBuoyancy.toFixed(0)}N</div>
                    <div style="width:100%; height:${hS}px; background:#10b981; border-radius:4px 4px 0 0; transition:height 1s;"></div>
                    <div style="margin-top:10px; font-size:12px; font-weight:bold;">Spinta Max</div>
                </div>
            </div>
            <div style="text-align:center; font-size:11px; color:#666; margin-top:-20px;">Confronto Forze</div>
        `;
        c.appendChild(div);
        
        // Grafico 2: Densità / Immersione (CORRETTO)
        const div2 = document.createElement('div'); div2.className='chart-box';
        
        // Calcolo percentuale immersa
        // Se rho_obj > rho_fluid, affonda (100% immerso)
        // Se rho_obj < rho_fluid, galleggia (percentuale = rho_obj / rho_fluid)
        let ratioRaw = (d.rho_o / d.rho_f) * 100;
        let displayRatio = Math.min(100, ratioRaw); // Tetto massimo 100%
        let labelColor = ratioRaw > 100 ? '#ef4444' : '#10b981'; // Rosso se affonda, Verde se galleggia
        let labelText = ratioRaw > 100 ? "Affonda (100% Immerso)" : "Galleggia";

        div2.innerHTML = `
            <div style="height:100%; display:flex; flex-direction:column; justify-content:center; align-items:center; padding:20px;">
                <div style="font-size:12px; text-transform:uppercase; color:#64748b; margin-bottom:5px;">Stato Oggetto</div>
                
                <div style="font-size:40px; font-weight:800; color:${labelColor};">
                    ${displayRatio.toFixed(1)}%
                </div>
                
                <div style="font-size:16px; font-weight:600; color:${labelColor}; margin-top:5px;">
                    ${labelText}
                </div>

                <div style="font-size:12px; color:#94a3b8; margin-top:15px; text-align:center;">
                    Densità Oggetto: ${d.rho_o}<br>Densità Fluido: ${d.rho_f}
                </div>
            </div>
        `;
        c.appendChild(div2);
    }
    // ...
    // ... dentro drawAllCharts ...

    else if(type === 'coulomb') {
        const k = 8.99e9;
        
        // --- GRAFICO 1: Legge dell'Inverso del Quadrato (1/r^2) ---
        let dataF = [];
        const prod = Math.abs(d.q1 * d.q2);
        const baseR = d.r;
        
        // Generiamo punti da 0.5r a 2.5r
        for(let i=0; i<=100; i++) {
            // Evitiamo r=0 aggiungendo un piccolo offset o partendo da un valore minimo
            let factor = 0.5 + (2.0 * i / 100); // Da 0.5x a 2.5x
            let rVal = Math.max(0.01, baseR * factor); 
            
            let fVal = k * (prod / (rVal * rVal));
            dataF.push({x: rVal, y: fVal});
        }
        createChart(c, "Forza vs Distanza", "r [m]", "F [N]", dataF, 1);
        
        // --- GRAFICO 2: Linearità (F vs q1) ---
        // FIX: Usiamo il valore assoluto per garantire che l'asse X cresca sempre
        let dataQ = [];
        let absQ1 = Math.abs(d.q1);
        if(absQ1 === 0) absQ1 = 1e-6; // Fallback per dare una scala se q1=0
        
        for(let i=0; i<=100; i++) {
            // Variamo la carica da 0 a 2 volte il valore attuale (in modulo)
            let qVar = (absQ1 * 2 / 100) * i; 
            
            // F = k * (qVar * q2) / r^2
            let fVal = k * (Math.abs(qVar * d.q2) / (d.r * d.r));
            
            dataQ.push({x: qVar, y: fVal});
        }
        createChart(c, "Linearità (F vs |q1|)", "|q1| [C]", "F [N]", dataQ, 2);
    }
    // ...
    else if(type === 'gas') {
        // Grafico 1: Isoterma (P vs V a T costante)
        // P = (nRT) / V
        const constant = d.n * 8.314 * d.T;
        let dataPV = [];
        
        // Disegniamo l'iperbole attorno al volume attuale
        // Range V: da 0.2*V a 3*V
        const baseV = d.V;
        for(let i=1; i<=100; i++) {
            let vVal = (baseV * 3 / 100) * i + (baseV * 0.1);
            let pVal = constant / vVal;
            dataPV.push({x: vVal, y: pVal});
        }
        createChart(c, "Isoterma (T cost)", "V [m³]", "P [Pa]", dataPV, 1);

        // Grafico 2: Isoocora/Isobara (V vs T a P costante)
        // V = (nR/P) * T --> Retta passante per l'origine (Legge di Charles)
        let dataVT = [];
        const slope = (d.n * 8.314) / d.P;
        
        for(let i=0; i<=100; i++) {
            let tVal = (d.T * 2 / 100) * i; // Da 0 a 2T
            let vVal = slope * tVal;
            dataVT.push({x: tVal, y: vVal});
        }
        createChart(c, "Legge di Charles (P cost)", "T [K]", "V [m³]", dataVT, 2);
    }
    // ...
    else if(type === 'doppler') {
        // Grafico: Frequenza Percepita vs Velocità Sorgente
        // Mostra l'asintoto quando Vs --> V_suono
        let dataF = [];
        const vSound = d.v;
        const limitV = vSound * 0.9; // Ci fermiamo al 90% per non rompere il grafico
        
        for(let i=0; i<=100; i++) {
            let simVs = (limitV / 100) * i; 
            let obsF = d.f * (vSound / (vSound - simVs));
            dataF.push({x: simVs, y: obsF});
        }
        createChart(c, "Effetto della Velocità", "Vs [m/s]", "F_obs [Hz]", dataF, 1);
        
        // Grafico 2: Shift Doppler (Delta F)
        let dataShift = [];
        for(let i=0; i<=100; i++) {
            let simVs = (limitV / 100) * i;
            let shift = (d.f * (vSound / (vSound - simVs))) - d.f;
            dataShift.push({x: simVs, y: shift});
        }
        createChart(c, "Variazione Freq. (Δf)", "Vs [m/s]", "Δf [Hz]", dataShift, 2);
    }
    // ...
    else if(type === 'doppler_away') {
        // Grafico: Frequenza vs Velocità (Decrescente)
        let dataF = [];
        const vSound = d.v;
        // Calcoliamo fino a una velocità ragionevole (es. 200 m/s)
        
        for(let i=0; i<=100; i++) {
            let simVs = (200 / 100) * i; 
            // Formula col PIÙ
            let obsF = d.f * (vSound / (vSound + simVs));
            dataF.push({x: simVs, y: obsF});
        }
        
        createChart(c, "Allontanamento (f decresce)", "Vs [m/s]", "F_obs [Hz]", dataF, 1);
        
        // Grafico 2: Delta F negativo
        let dataShift = [];
        for(let i=0; i<=100; i++) {
            let simVs = (200 / 100) * i;
            let shift = (d.f * (vSound / (vSound + simVs))) - d.f;
            dataShift.push({x: simVs, y: shift});
        }
        createChart(c, "Shift Doppler (Δf < 0)", "Vs [m/s]", "Δf [Hz]", dataShift, 2);
    }
    // ...
    else if(type === 'biot') {
        const mu0 = 4 * Math.PI * 1e-7;
        
        // Grafico 1: B vs r (Decadimento 1/r)
        let dataB = [];
        const baseR = d.r;
        for(let i=0; i<=100; i++) {
            // Da 0.2r a 3r
            let rVal = Math.max(0.01, (baseR * 3 / 100) * i + (baseR * 0.2));
            let bVal = (mu0 * d.I) / (2 * Math.PI * rVal);
            dataB.push({x: rVal, y: bVal});
        }
        createChart(c, "Campo vs Distanza (1/r)", "r [m]", "B [T]", dataB, 1);
        
        // Grafico 2: B vs I (Lineare)
        let dataI = [];
        const absI = Math.abs(d.I) || 1;
        for(let i=0; i<=100; i++) {
            let iVal = (absI * 2 / 100) * i;
            let bVal = (mu0 * iVal) / (2 * Math.PI * d.r);
            dataI.push({x: iVal, y: bVal});
        }
        createChart(c, "Campo vs Corrente (Lineare)", "I [A]", "B [T]", dataI, 2);
    }
  // ---------------------------------------------------------
// GRAFICI PIANO INCLINATO
// ---------------------------------------------------------
else if(type === 'piano') {
    const g = 9.81;
    let dataA = [], dataFa = [];

    // Grafico 1: Forza d'attrito vs Angolo
    for(let i=0; i<=90; i+=2) {
        let r = i * Math.PI / 180;
        let pPar = d.m * g * Math.sin(r);
        let pPerp = d.m * g * Math.cos(r);
        let fsMax = d.mu_s * pPerp;
        let fa = (pPar > fsMax) ? d.mu_k * pPerp : pPar;
        dataFa.push({x: i, y: fa});
    }

    // Grafico 2: Accelerazione vs Coefficiente Attrito
    for(let m=0; m<=1.5; m+=0.05) {
        const rad = d.theta * Math.PI / 180;
        let acc = g * (Math.sin(rad) - m * Math.cos(rad));
        dataA.push({x: m, y: Math.max(0, acc)});
    }

    createChart(c, "Attrito vs Angolo", "θ [°]", "Fa [N]", dataFa, 1);
    createChart(c, "Accelerazione vs Coeff. μk", "μk", "a [m/s²]", dataA, 2);
}
// ---------------------------------------------------------
// GRAFICI TORRICELLI
// ---------------------------------------------------------

else if(type === 'torricelli') {
    let dataX = [];
    // Altezza totale colonna (Acqua + Altezza foro attuale)
    const H_tot = d.h + d.H; 

    // Grafico: Gittata vs Altezza Foro da terra
    // Variamo l'altezza del foro (H_var) da 0 a H_tot
    for(let H_var = 0; H_var <= H_tot; H_var += H_tot/40) {
        let h_sopra = H_tot - H_var; // Quanta acqua rimane sopra
        let x = 2 * Math.sqrt(h_sopra * H_var);
        dataX.push({x: H_var, y: x});
    }

    createChart(c, "Gittata vs Altezza Foro (H)", "H [m]", "x [m]", dataX, 1);
    
    // Grafico 2: Velocità vs h (solo radice)
    let dataV = [];
    for(let h_test=0; h_test<=10; h_test+=0.5) {
        dataV.push({x: h_test, y: Math.sqrt(2*9.81*h_test)});
    }
    createChart(c, "Velocità vs Carico (h)", "h [m]", "v [m/s]", dataV, 2);
}
// ---------------------------------------------------------
// GRAFICI OTTICA
// ---------------------------------------------------------
else if(type === 'snell') {
    let dataTh = [];
    const rad = Math.PI / 180;
    const nRatio = d.n1 / d.n2;

    // Grafico: θ2 vs θ1 (da 0 a 90 gradi)
    // Mostra come l'angolo rifratto cresce, e se si interrompe (Riflessione Totale)
    for(let t1 = 0; t1 <= 90; t1 += 2) {
        let sinT2 = nRatio * Math.sin(t1 * rad);
        if (Math.abs(sinT2) <= 1) {
            let t2 = Math.asin(sinT2) * 180 / Math.PI;
            dataTh.push({x: t1, y: t2});
        } else {
            // Se riflessione totale, il grafico si interrompe o si può mostrare una linea piatta
            // Per chiarezza, interrompiamo la curva di rifrazione
            break; 
        }
    }

    createChart(c, "Angolo Rifratto vs Incidente", "θ1 [°]", "θ2 [°]", dataTh, 1);
    
    // Non serve un secondo grafico complesso, magari mostriamo l'indice n2 risultante se variasse th2
    // Ma per semplicità lasciamo solo il grafico degli angoli che è il più didattico
}
// ---------------------------------------------------------
// GRAFICI KEPLERO
// ---------------------------------------------------------
else if(type === 'keplero') {
    let dataV = [], dataT = [];
    const G = 6.674e-11;

    // Grafico 1: Velocità Orbitale vs Distanza (r)
    // v = sqrt(GM * (2/r - 1/a))
    const r_min = d.a * (1 - d.e);
    const r_max = d.a * (1 + d.e);
    for(let r = r_min; r <= r_max; r += (r_max - r_min)/20) {
        let v = Math.sqrt(G * d.M * (2/r - 1/d.a));
        dataV.push({x: r / 1e9, y: v}); // Distanza in milioni di km
    }

    // Grafico 2: Periodo vs Semiasse Maggiore (Terza Legge)
    for(let a_test = 0.5e11; a_test <= 5e11; a_test += 0.5e11) {
        let T = 2 * Math.PI * Math.sqrt(Math.pow(a_test, 3) / (G * d.M));
        dataT.push({x: a_test / 1.496e11, y: T / 86400 / 365}); // UA vs Anni
    }

    createChart(c, "Velocità vs Distanza", "r [Gm]", "v [m/s]", dataV, 1);
    createChart(c, "Periodo vs Semiasse (3° Legge)", "a [UA]", "T [Anni]", dataT, 2);
}
// ---------------------------------------------------------
// GRAFICI CENTRIPETA
// ---------------------------------------------------------
else if(type === 'centripeta') {
    let dataV = [], dataR = [];

    // Grafico 1: Forza vs Velocità (Parabola)
    for(let v_test = 0; v_test <= 20; v_test += 1) {
        let f = d.m * (v_test ** 2) / d.r;
        dataV.push({x: v_test, y: f});
    }

    // Grafico 2: Forza vs Raggio (Iperbole)
    for(let r_test = 0.5; r_test <= 10; r_test += 0.5) {
        let f = d.m * (d.v ** 2) / r_test;
        dataR.push({x: r_test, y: f});
    }

    createChart(c, "Forza vs Velocità (F ∝ v²)", "v [m/s]", "Fc [N]", dataV, 1);
    createChart(c, "Forza vs Raggio (F ∝ 1/r)", "r [m]", "Fc [N]", dataR, 2);
}
else if(type === 'circolare_cin') {
    let dataA = [];
    // Grafico Accelerazione vs Velocità
    for(let v = 0; v <= 20; v += 1) {
        dataA.push({x: v, y: (v**2)/d.r});
    }
    createChart(c, "Accelerazione vs Velocità", "v [m/s]", "ac [m/s²]", dataA, 1);
}
else if(type === 'circolare_din') {
    let dataF = [];
    // Grafico Forza vs Velocità
    for(let v = 0; v <= d.v * 2; v += d.v/10) {
        dataF.push({x: v, y: d.m * (v**2) / d.r});
    }
    createChart(c, "Forza Necessaria vs Velocità", "v [m/s]", "Fc [N]", dataF, 1);
}
// ---------------------------------------------------------
    // GRAFICI LEVA
    // ---------------------------------------------------------
    else if(type === 'leva') {
        let dataF = [];
        const MomentTarget = d.F1 * d.b1; 

        // Grafico: Forza 2 necessaria vs Braccio 2
        // F2 = M1 / b2
        // Mostriamo un range da 0.1m a 3 volte il braccio attuale
        const maxB = Math.max(2, d.b2 * 3);
        
        for(let b = 0.2; b <= maxB; b += 0.2) {
            let f = MomentTarget / b;
            dataF.push({x: b, y: f});
        }

        createChart(c, "Vantaggio della Leva (F2 vs b2)", "Braccio b2 [m]", "Forza F2 [N]", dataF, 1);
    }
    // ---------------------------------------------------------
    // GRAFICI CALORIMETRIA
    // ---------------------------------------------------------
    else if(type === 'calorimetria') {
        let dataQ = [];
        const mc = d.m * d.c; // Capacità termica

        // Grafico: Delta T vs Calore Fornito (Linearità)
        // Mostriamo da 0 fino a 2 volte il calore attuale
        const maxQ = Math.max(1000, d.Q * 1.5);
        
        for(let q = 0; q <= maxQ; q += maxQ/20) {
            let temp = q / mc;
            dataQ.push({x: q/1000, y: temp}); // Q in kJ
        }

        createChart(c, "Riscaldamento (ΔT vs Q)", "Calore [kJ]", "ΔT [°C]", dataQ, 1);
    }
   
    // ---------------------------------------------------------
    // GRAFICI CONTINUITÀ
    // ---------------------------------------------------------
    else if(type === 'continuita') {
        let dataV = [];
        const A1 = Math.PI * (d.d1/2)**2;
        
        // Grafico: Velocità v2 vs Diametro d2
        // Mostriamo cosa succede se stringiamo d2 da d1 fino a 1/10 di d1
        for(let diam = d.d1; diam >= d.d1 * 0.1; diam -= d.d1/20) {
            let A2_test = Math.PI * (diam/2)**2;
            let v = d.v1 * (A1 / A2_test);
            dataV.push({x: diam, y: v});
        }
        // Invertiamo l'array per avere l'asse X crescente (diametro che cresce) o decrescente?
        // Facciamo X: Diametro d2. Y: Velocità.
        // La curva sarà un'iperbole quadratica (1/x^2)
        dataV.sort((a,b) => a.x - b.x);

        createChart(c, "Velocità Uscita vs Diametro Uscita", "d2 [m]", "v2 [m/s]", dataV, 1);
    }
    // ---------------------------------------------------------
    // GRAFICI LORENTZ
    // ---------------------------------------------------------
    else if(type === 'lorentz') {
        let dataR = [];
        const mv_q = (d.m * 1e-6 * d.v) / (Math.abs(d.q * 1e-6)); // Costante mv/q

        // Grafico: Raggio vs Campo B
        // Iperbole r = k / B
        // Range B da 0.1 a 2.0 Tesla
        for(let b = 0.1; b <= 2.0; b += 0.1) {
            let r = mv_q / b;
            dataR.push({x: b, y: r});
        }

        createChart(c, "Raggio di Curvatura vs Campo B", "B [Tesla]", "r [m]", dataR, 1);
    }
    // ---------------------------------------------------------
    // GRAFICI VETTORI
    // ---------------------------------------------------------
    else if(type === 'parallelogramma') {
        let dataR = [];
        const deg2rad = Math.PI / 180;
        
        // Grafico: Risultante R vs Angolo
        // Da 0 (max) a 180 (min)
        for(let a = 0; a <= 180; a += 5) {
            let rad = a * deg2rad;
            let r_val = Math.sqrt(d.v1**2 + d.v2**2 + 2 * d.v1 * d.v2 * Math.cos(rad)); // Plus cos per regola parallelogramma
            // Nota: Se usassimo la regola del triangolo (coda-punta) l'angolo interno sarebbe 180-a, 
            // tornando a cos positivo. La formula è corretta per "angolo tra le code".
            
            dataR.push({x: a, y: r_val});
        }

        createChart(c, "Risultante vs Angolo", "Angolo θ [°]", "Risultante R", dataR, 1);
    }
}

function createChart(con, tit, xl, yl, data, id) {
    let div = document.createElement('div'); div.className='chart-box'; div.innerHTML=`<canvas id="c_${id}"></canvas>`; con.appendChild(div);
    const cvs = document.getElementById(`c_${id}`);
    const dpr = window.devicePixelRatio || 1;
    cvs.width = cvs.parentElement.offsetWidth * dpr; cvs.height = cvs.parentElement.offsetHeight * dpr;
    const ctx = cvs.getContext('2d'); ctx.setTransform(dpr,0,0,dpr,0,0); 
    const w=cvs.width/dpr, h=cvs.height/dpr, p=50;

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const axisCol = isDark ? '#475569' : '#cbd5e1';
    const textCol = isDark ? '#cbd5e1' : '#334155';

    ctx.strokeStyle=axisCol; ctx.lineWidth=1; 
    ctx.beginPath(); ctx.moveTo(p,h-p); ctx.lineTo(w-10,h-p); ctx.moveTo(p,h-p); ctx.lineTo(p,10); ctx.stroke();
    
    ctx.fillStyle=textCol; ctx.font="600 12px Inter"; ctx.fillText(tit,p,20); ctx.fillText(xl,w-40,h-15);
    ctx.save(); ctx.translate(15,p+50); ctx.rotate(-Math.PI/2); ctx.fillText(yl,0,0); ctx.restore();

    let maxX=-Infinity, maxY=-Infinity, minY=Infinity;
    data.forEach(d=>{ if(d.x>maxX)maxX=d.x; if(d.y>maxY)maxY=d.y; if(d.y<minY)minY=d.y; });
    let rgY = maxY-minY; if(rgY<0.001){rgY=(Math.abs(maxY)||10)*0.5; maxY+=rgY; minY-=rgY; rgY=maxY-minY;}
    if(maxX===0) maxX=10;

    ctx.strokeStyle="#2563eb"; ctx.lineWidth=2; ctx.beginPath();
    data.forEach((d,i)=>{
        let x = p + (d.x/maxX)*(w-p-20);
        let y = (h-p) - ((d.y-minY)/rgY)*(h-p-30);
        if(i===0)ctx.moveTo(x,y); else ctx.lineTo(x,y);
    });
    ctx.stroke();
    ctx.textAlign="right"; 
    ctx.fillText(minY.toFixed(1), p-10, h-p); ctx.fillText(maxY.toFixed(1), p-10, 30);
    
    if(App.isPlaying || App.simData) {
        let progress = 1;
        if(xl.includes("t")) progress = App.currentTime / App.maxTime;
        let curIdx = Math.min(Math.floor(progress * (data.length-1)), data.length-1);
        let pt = data[curIdx];
        let px = p + (pt.x/maxX)*(w-p-20);
        let py = (h-p) - ((pt.y-minY)/rgY)*(h-p-30);
        ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI*2); ctx.fillStyle="red"; ctx.fill();
    }

}

/* =========================================
   6. DEEP LINKING SYSTEM
   ========================================= */
function updateURLState() {
    if(!App.problem) return;
    
    const params = new URLSearchParams();
    
    // Salva ID e Incognita
    params.set('p', App.problem.id); 
    const inc = document.getElementById('select-incognita').value;
    params.set('inc', inc);

    // Salva i valori degli input attuali
    App.problem.variabili.forEach(v => {
        if(v.id !== inc) {
            const valEl = document.getElementById(`inp_${v.id}`);
            const unitEl = document.getElementById(`unit_${v.id}`);
            
            if(valEl) params.set(v.id, valEl.value);
            if(unitEl) params.set(`u_${v.id}`, unitEl.value); 
        }
    });

    // Aggiorna l'URL nella barra degli indirizzi senza ricaricare
    const newUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState({}, '', newUrl);
}

function initFromURL() {
    console.log("Tentativo di caricamento da URL...");
    const params = new URLSearchParams(window.location.search);
    const pId = params.get('p');
    
    if(!pId) {
        console.log("Nessun ID problema trovato nell'URL.");
        return false;
    }

    // 1. Cerca il problema nel Database
    const prob = DATABASE.find(x => x.id === pId);
    if(!prob) {
        console.error("ID Problema non trovato nel DB:", pId);
        return false;
    }

    // 2. Carica il problema
    loadProblem(prob);

    // 3. Imposta l'incognita corretta
    const inc = params.get('inc');
    if(inc) {
        const sel = document.getElementById('select-incognita');
        if(sel) { 
            sel.value = inc; 
            refreshInputs(); // Rigenera gli input
        }
    }

    // 4. Riempie i valori (con un piccolo ritardo per sicurezza)
    setTimeout(() => {
        prob.variabili.forEach(v => {
            // Valore numerico
            if(params.has(v.id)) {
                const el = document.getElementById(`inp_${v.id}`);
                if(el) el.value = params.get(v.id);
            }
            // Unità di misura
            if(params.has(`u_${v.id}`)) {
                const el = document.getElementById(`unit_${v.id}`);
                if(el) el.value = params.get(`u_${v.id}`);
            }
        });

        // 5. Avvia il calcolo e la simulazione
        App.ghostData = null;
        calculate();
        play();
        
    }, 50);

    console.log("Caricamento da URL riuscito per:", pId);
    return true; // Importante: restituisce true per nascondere la landing page
}

function copyShareLink() {
    updateURLState(); 
    const url = window.location.href;
    navigator.clipboard.writeText(url).then(() => {
        const btn = document.getElementById('btn-share');
        const original = btn.innerHTML;
        btn.innerHTML = '<span class="material-icons-round" style="color:var(--success-text)">check</span>';
        setTimeout(() => btn.innerHTML = original, 2000);
    });
}
/* =========================================
   6. STRUMENTI AVANZATI (Costanti & Convertitore Pro)
   ========================================= */

// DATABASE COSTANTI
const CONSTANTS_DB = [
    { sym: "c", val: "299 792 458", unit: "m/s", name: "Velocità della luce (vuoto)" },
    { sym: "g", val: "9.80665", unit: "m/s²", name: "Accelerazione gravità (Terra)" },
    { sym: "G", val: "6.674 × 10⁻¹¹", unit: "N·m²/kg²", name: "Costante di gravitazione univ." },
    { sym: "h", val: "6.626 × 10⁻³⁴", unit: "J·s", name: "Costante di Planck" },
    { sym: "e", val: "1.602 × 10⁻¹⁹", unit: "C", name: "Carica elementare" },
    { sym: "N_A", val: "6.022 × 10²³", unit: "mol⁻¹", name: "Numero di Avogadro" },
    { sym: "R", val: "8.314", unit: "J/(mol·K)", name: "Costante dei gas" },
    { sym: "atm", val: "101 325", unit: "Pa", name: "Pressione atmosferica std." }
];

// DATABASE CONVERTITORE (Con Icone e Temperature)
// DATABASE CONVERTITORE ESTESO (Mega Pack)
const CONVERTER_DATA = {
    lunghezza: {
        units: { "m": 1, "km": 1000, "cm": 0.01, "mm": 0.001, "mi": 1609.34, "ft": 0.3048, "in": 0.0254, "yd": 0.9144, "nm": 1e-9, "Å": 1e-10 },
        name: "Lunghezza", icon: "straighten"
    },
    area: {
        units: { "m²": 1, "km²": 1e6, "cm²": 0.0001, "mm²": 1e-6, "ha": 10000, "ft²": 0.0929, "ac": 4046.86 },
        name: "Area", icon: "crop_square"
    },
    volume: {
        units: { "m³": 1, "L": 0.001, "mL": 1e-6, "cm³": 1e-6, "ft³": 0.0283, "gal (US)": 0.003785 },
        name: "Volume", icon: "view_in_ar"
    },
    massa: {
        units: { "kg": 1, "g": 0.001, "mg": 1e-6, "t": 1000, "lb": 0.453592, "oz": 0.02835, "slug": 14.5939 },
        name: "Massa", icon: "scale"
    },
    tempo: {
        units: { "s": 1, "min": 60, "h": 3600, "d": 86400, "yr": 31536000, "ms": 0.001, "µs": 1e-6, "ns": 1e-9 },
        name: "Tempo", icon: "schedule"
    },
    velocita: {
        units: { "m/s": 1, "km/h": 0.277778, "mph": 0.44704, "kn": 0.514444, "c (luce)": 299792458 },
        name: "Velocità", icon: "speed"
    },
    forza: {
        units: { "N": 1, "kN": 1000, "dyn": 1e-5, "lbf": 4.44822, "kgf": 9.80665 },
        name: "Forza", icon: "fitness_center"
    },
    pressione: {
        units: { "Pa": 1, "kPa": 1000, "bar": 100000, "atm": 101325, "psi": 6894.76, "mmHg": 133.322 },
        name: "Pressione", icon: "compress"
    },
    energia: {
        units: { "J": 1, "kJ": 1000, "cal": 4.184, "kcal": 4184, "Wh": 3600, "kWh": 3.6e6, "eV": 1.60218e-19, "BTU": 1055.06 },
        name: "Energia", icon: "bolt"
    },
    potenza: {
        units: { "W": 1, "kW": 1000, "MW": 1e6, "hp": 745.7, "cv": 735.5 },
        name: "Potenza", icon: "flash_on"
    },
    angolo: {
        units: { "deg (°)": 1, "rad": 57.2958, "grad": 0.9, "giro": 360 },
        name: "Angolo", icon: "pie_chart"
    },
    temperatura: { 
        units: { "C": "Celsius", "F": "Fahrenheit", "K": "Kelvin" },
        name: "Temperatura", icon: "thermostat", isSpecial: true 
    }
};

// FUNZIONE PRINCIPALE: Carica lo strumento e nasconde i problemi
function loadTool(toolType) {
    if(typeof pause === 'function') pause(); // Ferma simulazioni
    
    // Switch Interfacce
    document.getElementById('problem-interface').style.display = 'none';
    const toolsDiv = document.getElementById('tools-interface');
    toolsDiv.style.display = 'block';
    toolsDiv.innerHTML = ''; 
    
    const titleEl = document.getElementById('problem-title');
    
    if (toolType === 'constants') {
        titleEl.innerText = "Costanti Fisiche";
        renderConstantsTable(toolsDiv);
    } else if (toolType === 'converter') {
        titleEl.innerText = "Convertitore";
        renderConverter(toolsDiv);
    }
}

// RENDERIZZA TABELLA COSTANTI
function renderConstantsTable(container) {
    let rows = CONSTANTS_DB.map(c => `
        <tr>
            <td class="symbol-col">$$${c.sym}$$</td>
            <td style="font-family:var(--font-mono); font-weight:700;">${c.val}</td>
            <td>${c.unit}</td>
            <td>${c.name}</td>
        </tr>
    `).join('');

    container.innerHTML = `
        <div class="tools-card">
            <h3 style="margin-bottom:20px; color:var(--primary);">Valori Fondamentali</h3>
            <div class="table-responsive">
                <table class="const-table">
                    <thead><tr><th>Simbolo</th><th>Valore</th><th>Unità</th><th>Descrizione</th></tr></thead>
                    <tbody>${rows}</tbody>
                </table>
            </div>
        </div>
    `;
    if(window.MathJax) MathJax.typesetPromise([container]);
}

// RENDERIZZA CONVERTITORE (Versione PRO a Griglia)
function renderConverter(container) {
    const categories = Object.keys(CONVERTER_DATA);
    
    container.innerHTML = `
        <div class="converter-container">
            <div class="conv-category-grid" id="cat-chips">
                ${categories.map(k => `
                    <div class="btn-category-tile ${k==='lunghezza'?'active':''}" 
                         onclick="changeConvCategory('${k}')" id="chip_${k}">
                        <span class="material-icons-round">${CONVERTER_DATA[k].icon}</span>
                        <span>${CONVERTER_DATA[k].name}</span>
                    </div>
                `).join('')}
            </div>

            <div class="conv-cards-wrapper">
                <div class="conv-card">
                    <label>Valore</label>
                    <input type="number" id="inp-left" class="conv-input" value="1" placeholder="0">
                    <select id="sel-left" class="conv-select"></select>
                </div>

                <button class="btn-swap" id="btn-swap" title="Scambia"><span class="material-icons-round">swap_horiz</span></button>

                <div class="conv-card">
                    <label>Risultato</label>
                    <input type="number" id="inp-right" class="conv-input" placeholder="0">
                    <select id="sel-right" class="conv-select"></select>
                </div>
            </div>

            <div class="formula-box" id="formula-display">Seleziona le unità</div>
        </div>
    `;

    // Init Stato
    window.currentConvCat = 'lunghezza';
    initConvSelectors();
    
    // Listeners
    document.getElementById('inp-left').oninput = () => calcConv('L');
    document.getElementById('inp-right').oninput = () => calcConv('R');
    document.getElementById('sel-left').onchange = () => calcConv('L');
    document.getElementById('sel-right').onchange = () => calcConv('L');
    document.getElementById('btn-swap').onclick = () => {
        const sL = document.getElementById('sel-left'); const sR = document.getElementById('sel-right');
        const temp = sL.value; sL.value = sR.value; sR.value = temp;
        calcConv('L');
    };
}

// Cambio Categoria (Click su Griglia)
window.changeConvCategory = (cat) => {
    document.querySelectorAll('.btn-category-tile').forEach(b => b.classList.remove('active'));
    const activeBtn = document.getElementById(`chip_${cat}`);
    if(activeBtn) activeBtn.classList.add('active');

    window.currentConvCat = cat;
    initConvSelectors();
}

// Popola le Select
function initConvSelectors() {
    const data = CONVERTER_DATA[window.currentConvCat];
    const unitKeys = Object.keys(data.units);
    
    const opts = unitKeys.map(u => `<option value="${u}">${u} ${(data.isSpecial?data.units[u]:'')}</option>`).join('');
    const sL = document.getElementById('sel-left');
    const sR = document.getElementById('sel-right');
    
    sL.innerHTML = opts; sR.innerHTML = opts;
    if(unitKeys.length > 1) sR.selectedIndex = 1; 
    document.getElementById('inp-left').value = 1;
    calcConv('L');
}

// Calcolo
function calcConv(source) {
    const cat = window.currentConvCat;
    const data = CONVERTER_DATA[cat];
    const inpL = document.getElementById('inp-left');
    const inpR = document.getElementById('inp-right');
    const uL = document.getElementById('sel-left').value;
    const uR = document.getElementById('sel-right').value;
    const formulaBox = document.getElementById('formula-display');

    let val = parseFloat(source === 'L' ? inpL.value : inpR.value);
    if(isNaN(val)) { 
        if(source==='L') inpR.value=''; else inpL.value=''; 
        formulaBox.innerText = "Inserisci un numero"; return; 
    }

    let res = 0;
    // Logica Temperatura
    if(cat === 'temperatura') {
        let kVal = 0;
        // To Kelvin
        if(source === 'L') { kVal = uL==='C' ? val+273.15 : uL==='F' ? (val-32)*5/9+273.15 : val; } 
        else { kVal = uR==='C' ? val+273.15 : uR==='F' ? (val-32)*5/9+273.15 : val; }
        // From Kelvin
        let target = (source === 'L') ? uR : uL;
        res = target==='C' ? kVal-273.15 : target==='F' ? (kVal-273.15)*9/5+32 : kVal;
        formulaBox.innerText = `Conversione Temperatura (${uL} ↔ ${uR})`;
    } else {
        // Logica Standard
        const fL = data.units[uL]; const fR = data.units[uR];
        if(source === 'L') res = val * (fL / fR);
        else res = val * (fR / fL);
        
        let ratio = fL / fR;
        formulaBox.innerHTML = ratio >= 1 ? `Moltiplica per <strong>${parseFloat(ratio.toPrecision(4))}</strong>` : `Dividi per <strong>${parseFloat((1/ratio).toPrecision(4))}</strong>`;
    }

    let txt = parseFloat(res.toPrecision(6));
    if(Math.abs(res)>0 && (Math.abs(res)<1e-4 || Math.abs(res)>1e6)) txt = res.toExponential(4);
    
    if(source === 'L') inpR.value = txt; else inpL.value = txt;
}
/* =========================================
   AVVIO DELL'APP (Sposta questo blocco ALLA FINE del file)
   ========================================= */
document.addEventListener('DOMContentLoaded', () => { 
    console.log("App Avviata. Controllo link...");

    // 1. Carica il tema
    const theme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', theme);
    
    // 2. Genera il Menu
    // (Assicuriamoci che initUI esista prima di chiamarla)
    if (typeof initUI === 'function') {
        initUI(); 
    } else {
        console.error("Errore: initUI non trovata!");
    }
    
    // 3. CONTROLLO LINK
    const params = new URLSearchParams(window.location.search);
    const hasLink = params.has('p'); // C'è un parametro 'p'?
    const problemID = params.get('p');

    if (hasLink) {
        console.log("Link rilevato per ID:", problemID);
        
        // Tentiamo di caricare
        // Nota: initFromURL deve essere definita nel file
        const success = (typeof initFromURL === 'function') ? initFromURL() : false;
        
        if (success) {
            console.log("Caricamento riuscito. Nascondo Landing Page.");
            // NASCONDI LANDING PAGE
            const landing = document.getElementById('landing-screen');
            if(landing) {
                landing.style.display = 'none'; // Nascondi immediato
                landing.classList.add('hidden'); // Classe CSS per sicurezza
            }
        } else {
            console.warn("Caricamento fallito (ID non trovato o funzione mancante). Carico Default.");
            if(typeof DATABASE !== 'undefined' && DATABASE.length > 0) {
                loadProblem(DATABASE[0]);
            }
        }
    } else {
        console.log("Nessun link. Carico Home.");
        // Nessun link, comportamento standard
        if(typeof DATABASE !== 'undefined' && DATABASE.length > 0) {
            loadProblem(DATABASE[0]); 
        }
    }
    
    // Avvia loop
    requestAnimationFrame(loop); 
});
/* =========================================
   HELPER GRAFICO: Disegna Frecce
   ========================================= */
function drawArrow(ctx, fromX, fromY, toX, toY, color) {
    const headlen = 12; // Lunghezza della punta
    const angle = Math.atan2(toY - fromY, toX - fromX);
    
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color; // Colore anche per riempire la punta?
    ctx.lineWidth = 3;     // Freccia un po' più spessa
    
    // Asta della freccia
    ctx.beginPath();
    ctx.moveTo(fromX, fromY);
    ctx.lineTo(toX, toY);
    ctx.stroke();
    
    // Punta della freccia
    ctx.beginPath();
    ctx.moveTo(toX, toY);
    ctx.lineTo(toX - headlen * Math.cos(angle - Math.PI / 6), toY - headlen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(toX - headlen * Math.cos(angle + Math.PI / 6), toY - headlen * Math.sin(angle + Math.PI / 6));
    ctx.lineTo(toX, toY);
    ctx.lineTo(toX - headlen * Math.cos(angle - Math.PI / 6), toY - headlen * Math.sin(angle - Math.PI / 6));
    ctx.fill(); // Riempiamo la punta per renderla più visibile
    ctx.stroke();
    
    ctx.restore();
}
/* =========================================
   GESTIONE RIDIMENSIONAMENTO (Keep Alive)
   ========================================= */
window.addEventListener('resize', () => {
    // Se stiamo visualizzando una simulazione, ridisegnala subito
    // per adattarla alla nuova larghezza della finestra
    if(App.simData) {
        renderSim();
        // Se i grafici sono visibili, ridisegna anche loro
        if(document.getElementById('charts-wrapper').style.display !== 'none') {
            drawAllCharts();
        }
    }
});
// Helper per disegnare quote (linea con stanghette)
function drawDimensionLine(ctx, x1, y1, x2, y2, text) {
    ctx.save();
    ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 1;
    
    // Linea principale
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    
    // Stanghette alle estremità (perpendicolari)
    const len = 4;
    const isVert = Math.abs(x1 - x2) < Math.abs(y1 - y2);
    
    ctx.beginPath();
    if(isVert) { // Verticale -> stanghette orizzontali
        ctx.moveTo(x1 - len, y1); ctx.lineTo(x1 + len, y1);
        ctx.moveTo(x2 - len, y2); ctx.lineTo(x2 + len, y2);
    } else { // Orizzontale -> stanghette verticali
        ctx.moveTo(x1, y1 - len); ctx.lineTo(x1, y1 + len);
        ctx.moveTo(x2, y2 - len); ctx.lineTo(x2, y2 + len);
    }
    ctx.stroke();

    // Testo al centro
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    // Sfondo per il testo per renderlo leggibile
    const mx = (x1+x2)/2;
    const my = (y1+y2)/2;
    ctx.clearRect(mx - 20, my - 8, 40, 16); 
    ctx.fillText(text, mx, my);
    
    ctx.restore();
}