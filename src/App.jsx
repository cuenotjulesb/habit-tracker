import React, { useState, useEffect } from 'react';
import { 
  Check, 
  Plus, 
  Trash2, 
  BarChart3, 
  Book, 
  Target, 
  Calendar, 
  Sparkles,
  Trophy,
  Zap,
  Star,
  Sword,
  Scroll,
  Map,
  X,
  Clock // Ajout de l'icône Clock
} from 'lucide-react';

// --- Utilitaires de Date ---
const getLocalDateString = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getPastDates = (days) => {
  const dates = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    dates.push({
      full: getLocalDateString(d),
      dayName: d.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', ''),
      dayNum: d.getDate()
    });
  }
  return dates;
};

// --- Composants UI "RPG Style" ---

const Card = ({ children, className = "" }) => (
  <div className={`bg-slate-800/50 backdrop-blur-md border border-slate-700 rounded-2xl p-6 shadow-xl ${className}`}>
    {children}
  </div>
);

const XPBar = ({ xp, level }) => {
  const xpToNextLevel = level * 100;
  const progress = Math.min((xp / xpToNextLevel) * 100, 100);

  return (
    <div className="flex flex-col w-full max-w-xs gap-1">
      <div className="flex justify-between text-xs font-bold uppercase tracking-wider text-slate-400">
        <span className="flex items-center gap-1 text-yellow-400"><Trophy size={12} /> Niveau {level}</span>
        <span>{xp} / {xpToNextLevel} XP</span>
      </div>
      <div className="h-3 w-full bg-slate-900 rounded-full overflow-hidden border border-slate-700 shadow-inner">
        <div 
          className="h-full bg-gradient-to-r from-yellow-600 via-yellow-400 to-yellow-200 transition-all duration-1000 ease-out shadow-[0_0_10px_rgba(250,204,21,0.5)]"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
};

// --- Composant Principal ---

export default function App() {
  const [activeTab, setActiveTab] = useState('tracker');
  const [showEventModal, setShowEventModal] = useState(false);
  const [newEvent, setNewEvent] = useState({ title: '', date: '', tag: 'Quête' });

  // --- State & Gamification ---
  const [player, setPlayer] = useState(() => {
    const saved = localStorage.getItem('rpg_player');
    return saved ? JSON.parse(saved) : { xp: 0, level: 1 };
  });

  const [habits, setHabits] = useState(() => {
    const saved = localStorage.getItem('rpg_habits');
    return saved ? JSON.parse(saved) : [
      { id: 1, name: 'Potion de Vie (Eau 2L)', history: [] },
      { id: 2, name: 'Méditation Mana', history: [] }
    ];
  });

  const [journal, setJournal] = useState(() => {
    const saved = localStorage.getItem('rpg_journal');
    let data = saved ? JSON.parse(saved) : { weekGoal: [], dayGoal: [], notes: '' };
    
    if (typeof data.weekGoal === 'string') {
      data.weekGoal = data.weekGoal ? [{ id: Date.now(), text: data.weekGoal, completed: false }] : [];
    }
    if (typeof data.dayGoal === 'string') {
      data.dayGoal = data.dayGoal ? [{ id: Date.now() + 1, text: data.dayGoal, completed: false }] : [];
    }
    return data;
  });

  const [vision, setVision] = useState(() => {
    const saved = localStorage.getItem('rpg_vision');
    return saved ? JSON.parse(saved) : { short: '', medium: '', long: '' };
  });

  const [events, setEvents] = useState(() => {
    const saved = localStorage.getItem('rpg_events');
    return saved ? JSON.parse(saved) : [
      { id: 1, title: 'Boss Fight (Examen)', date: '2025-06-15', tag: 'Important' }
    ];
  });

  // Sauvegarde
  useEffect(() => { localStorage.setItem('rpg_player', JSON.stringify(player)); }, [player]);
  useEffect(() => { localStorage.setItem('rpg_habits', JSON.stringify(habits)); }, [habits]);
  useEffect(() => { localStorage.setItem('rpg_journal', JSON.stringify(journal)); }, [journal]);
  useEffect(() => { localStorage.setItem('rpg_vision', JSON.stringify(vision)); }, [vision]);
  useEffect(() => { localStorage.setItem('rpg_events', JSON.stringify(events)); }, [events]);

  const todayStr = getLocalDateString();

  // --- Logique Métier ---
  const gainXP = (amount) => {
    let newXp = player.xp + amount;
    let newLevel = player.level;
    const xpToNext = newLevel * 100;

    if (newXp >= xpToNext) {
      newXp -= xpToNext;
      newLevel += 1;
    }
    setPlayer({ xp: newXp, level: newLevel });
  };

  const toggleHabit = (id) => {
    setHabits(habits.map(h => {
      if (h.id === id) {
        const isCompletedToday = h.history.includes(todayStr);
        if (!isCompletedToday) gainXP(15); 
        else setPlayer(p => ({...p, xp: Math.max(0, p.xp - 15)}));

        return {
          ...h,
          history: isCompletedToday 
            ? h.history.filter(d => d !== todayStr)
            : [...h.history, todayStr]
        };
      }
      return h;
    }));
  };

  const calculateStreak = (history) => {
    if (!history.length) return 0;
    const sorted = [...history].sort((a, b) => new Date(b) - new Date(a));
    if (sorted[0] !== todayStr && sorted[0] !== getLocalDateString(new Date(Date.now() - 86400000))) return 0;

    let streak = 0;
    let current = new Date(sorted[0]);
    for (let i = 0; i < sorted.length; i++) {
      const d = new Date(sorted[i]);
      const diffDays = Math.ceil(Math.abs(current - d) / (1000 * 60 * 60 * 24)); 
      if (i === 0 || diffDays <= 1) {
        streak++;
        current = d;
      } else break;
    }
    return streak;
  };

  // --- Logique Checklist Journal ---
  const addJournalItem = (field, text) => {
    if (!text.trim()) return;
    setJournal(prev => ({
      ...prev,
      [field]: [...prev[field], { id: Date.now(), text, completed: false }]
    }));
  };

  const toggleJournalItem = (field, id) => {
    setJournal(prev => ({
      ...prev,
      [field]: prev[field].map(item => {
        if(item.id === id) {
           if(!item.completed) gainXP(5);
           return { ...item, completed: !item.completed };
        }
        return item;
      })
    }));
  };

  const deleteJournalItem = (field, id) => {
    setJournal(prev => ({
      ...prev,
      [field]: prev[field].filter(item => item.id !== id)
    }));
  };

  // --- Logique Ajout Événement ---
  const handleAddEvent = (e) => {
    e.preventDefault();
    if (!newEvent.title || !newEvent.date) return;
    
    setEvents([...events, { 
        id: Date.now(), 
        title: newEvent.title, 
        date: newEvent.date, 
        tag: newEvent.tag 
    }].sort((a,b) => new Date(a.date) - new Date(b.date)));
    
    setShowEventModal(false);
    setNewEvent({ title: '', date: '', tag: 'Quête' });
  };

  // Trouver le prochain événement important
  const nextImportantEvent = events
    .filter(e => e.tag === 'Important' && new Date(e.date) >= new Date(todayStr))
    .sort((a, b) => new Date(a.date) - new Date(b.date))[0];

  // --- Rendu ---
  return (
    <div className="min-h-screen bg-slate-900 text-slate-200 font-sans pb-24 md:pb-10 selection:bg-indigo-500/30">
      
      {/* Header RPG */}
      <header className="sticky top-0 z-20 bg-slate-900/90 backdrop-blur-md px-6 py-4 border-b border-slate-800">
        <div className="max-w-4xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="bg-gradient-to-br from-indigo-600 to-purple-600 p-2.5 rounded-xl shadow-lg shadow-indigo-500/20">
              <Sword size={20} className="text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white leading-tight">Héros</h1>
              <div className="text-xs text-slate-400 font-medium">Tableau de Bord</div>
            </div>
          </div>
          
          <XPBar xp={player.xp} level={player.level} />

          {/* Desktop Nav */}
          <nav className="hidden md:flex bg-slate-800 p-1 rounded-xl border border-slate-700">
            {[
              { id: 'tracker', icon: Zap, label: 'Quêtes' },
              { id: 'journal', icon: Scroll, label: 'Journal' },
              { id: 'vision', icon: Map, label: 'Carte' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all ${
                  activeTab === tab.id 
                    ? 'bg-slate-700 text-white shadow-md' 
                    : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800'
                }`}
              >
                <tab.icon size={16} /> {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 mt-8">
        
        {/* --- ONGLET 1: QUÊTES (Tracker) --- */}
        {activeTab === 'tracker' && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Graphique Stats RPG */}
            <Card className="relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-600/20 rounded-full blur-3xl -z-10 group-hover:bg-indigo-600/30 transition-all duration-700" />
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <BarChart3 className="text-indigo-400" /> Stats Hebdo
                  </h2>
                  <p className="text-slate-400 text-sm">Performance des 7 derniers jours</p>
                </div>
                <div className="bg-indigo-900/50 border border-indigo-500/30 px-3 py-1 rounded-full text-xs font-bold text-indigo-300">
                  {habits.length} Quêtes Actives
                </div>
              </div>
              <div className="flex justify-between items-end h-48 gap-2 md:gap-4">
                {getPastDates(7).map((dateObj, i) => {
                  const completedCount = habits.filter(h => h.history.includes(dateObj.full)).length;
                  const total = habits.length || 1;
                  const percent = Math.round((completedCount / total) * 100);
                  const isToday = dateObj.full === todayStr;
                  let barColor = "from-slate-600 to-slate-700";
                  if (percent > 30) barColor = "from-indigo-600 to-indigo-800";
                  if (percent > 70) barColor = "from-emerald-500 to-emerald-700";
                  if (percent === 100) barColor = "from-yellow-400 to-orange-500";
                  return (
                    <div key={i} className="flex flex-col items-center gap-2 flex-1 h-full group/bar cursor-pointer">
                      <div className="relative w-full flex-1 bg-slate-900/50 rounded-xl overflow-hidden flex items-end border border-slate-800 shadow-inner">
                        <div 
                          className={`w-full transition-all duration-1000 ease-out rounded-t-sm bg-gradient-to-t ${barColor} relative`}
                          style={{ height: `${percent}%` }} 
                        >
                            <div className="absolute top-0 left-0 w-full h-[2px] bg-white/50" />
                        </div>
                        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover/bar:opacity-100 transition-all z-10">
                           <div className="bg-black/80 backdrop-blur px-2 py-1 rounded text-xs font-bold text-white border border-slate-700">
                             {completedCount}/{total}
                           </div>
                        </div>
                      </div>
                      <span className={`text-[10px] font-bold uppercase tracking-wider ${isToday ? 'text-indigo-400' : 'text-slate-500'}`}>
                        {dateObj.dayName}
                      </span>
                    </div>
                  );
                })}
              </div>
            </Card>

            {/* Liste des Quêtes */}
            <div className="space-y-4">
               <div className="flex items-center gap-2 mb-2">
                 <h3 className="text-lg font-bold text-white">Quêtes Quotidiennes</h3>
                 <span className="text-xs bg-slate-800 px-2 py-1 rounded text-slate-400">Réinitialisation à minuit</span>
               </div>
               <div className="relative group">
                 <div className="absolute -inset-0.5 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-xl opacity-30 group-focus-within:opacity-100 transition duration-500 blur"></div>
                 <input 
                   type="text"
                   placeholder="Nouvelle quête..."
                   className="relative w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
                   onKeyDown={(e) => {
                     if (e.key === 'Enter' && e.target.value.trim()) {
                       setHabits([...habits, { id: Date.now(), name: e.target.value, history: [] }]);
                       e.target.value = '';
                     }
                   }}
                 />
               </div>
              {habits.map(habit => {
                const isDone = habit.history.includes(todayStr);
                const streak = calculateStreak(habit.history);
                return (
                  <div key={habit.id} 
                    className={`group relative flex items-center justify-between p-4 rounded-xl border transition-all duration-300 overflow-hidden ${
                      isDone 
                        ? 'bg-slate-900/40 border-slate-800' 
                        : 'bg-slate-800 border-slate-700 hover:border-indigo-500/50 hover:shadow-[0_0_15px_rgba(99,102,241,0.15)]'
                    }`}
                  >
                    <div className={`absolute left-0 top-0 bottom-0 w-1 transition-colors ${isDone ? 'bg-slate-700' : 'bg-indigo-500'}`} />
                    <div className="flex items-center gap-4 pl-2">
                      <button
                        onClick={() => toggleHabit(habit.id)}
                        className={`h-10 w-10 rounded-lg flex items-center justify-center transition-all duration-300 border ${
                          isDone 
                            ? 'bg-indigo-600 border-indigo-500 text-white shadow-[0_0_10px_rgba(79,70,229,0.5)]' 
                            : 'bg-slate-900 border-slate-600 text-slate-600 hover:border-slate-400'
                        }`}
                      >
                        {isDone ? <Check size={20} strokeWidth={3} /> : <div className="w-2 h-2 bg-slate-600 rounded-full" />}
                      </button>
                      <div>
                        <h3 className={`font-bold text-sm md:text-base ${isDone ? 'text-slate-500 line-through' : 'text-slate-200'}`}>
                          {habit.name}
                        </h3>
                        <div className="flex items-center gap-2 text-xs mt-1">
                          <span className="text-yellow-500 font-bold flex items-center gap-1">
                             <Zap size={10} fill="currentColor" /> +15 XP
                          </span>
                          {streak > 1 && (
                            <span className="text-orange-400 font-bold flex items-center gap-1 bg-orange-400/10 px-1.5 rounded">
                               🔥 Combo x{streak}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <button 
                      onClick={() => setHabits(habits.filter(h => h.id !== habit.id))}
                      className="p-2 text-slate-600 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* --- ONGLET 2: JOURNAL (Adventure Log) --- */}
        {activeTab === 'journal' && (
          <div className="grid md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
             <div className="space-y-6">
               <Card className="border-l-4 border-l-blue-500 bg-slate-800">
                 <div className="flex items-center gap-2 mb-3 text-blue-400 font-bold text-sm uppercase tracking-wide">
                   <Target size={16} /> Quête Principale (Semaine)
                 </div>
                 <div className="space-y-2 mb-4">
                    {journal.weekGoal.map(item => (
                        <div key={item.id} className="flex items-center gap-3 group">
                             <button 
                                onClick={() => toggleJournalItem('weekGoal', item.id)}
                                className={`flex-shrink-0 w-5 h-5 rounded border flex items-center justify-center transition-all ${
                                    item.completed ? 'bg-blue-500 border-blue-500 text-white' : 'bg-slate-900 border-slate-600 hover:border-blue-400'
                                }`}
                             >
                                {item.completed && <Check size={14} strokeWidth={3} />}
                             </button>
                             <span className={`flex-1 text-sm ${item.completed ? 'text-slate-500 line-through' : 'text-slate-300'}`}>
                                 {item.text}
                             </span>
                             <button 
                                onClick={() => deleteJournalItem('weekGoal', item.id)}
                                className="text-slate-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                             >
                                <Trash2 size={14} />
                             </button>
                        </div>
                    ))}
                    {journal.weekGoal.length === 0 && <div className="text-slate-600 text-sm italic">Aucune étape définie...</div>}
                 </div>
                 <div className="flex gap-2">
                     <input 
                        className="flex-1 bg-slate-900/50 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                        placeholder="Ajouter une étape..."
                        onKeyDown={(e) => {
                            if(e.key === 'Enter' && e.target.value.trim()){
                                addJournalItem('weekGoal', e.target.value);
                                e.target.value = '';
                            }
                        }}
                     />
                 </div>
               </Card>

               <Card className="border-l-4 border-l-emerald-500 bg-slate-800">
                 <div className="flex items-center gap-2 mb-3 text-emerald-400 font-bold text-sm uppercase tracking-wide">
                   <Check size={16} /> Mission du Jour
                 </div>
                 <div className="space-y-2 mb-4">
                    {journal.dayGoal.map(item => (
                        <div key={item.id} className="flex items-center gap-3 group">
                             <button 
                                onClick={() => toggleJournalItem('dayGoal', item.id)}
                                className={`flex-shrink-0 w-5 h-5 rounded border flex items-center justify-center transition-all ${
                                    item.completed ? 'bg-emerald-500 border-emerald-500 text-white' : 'bg-slate-900 border-slate-600 hover:border-emerald-400'
                                }`}
                             >
                                {item.completed && <Check size={14} strokeWidth={3} />}
                             </button>
                             <span className={`flex-1 text-sm ${item.completed ? 'text-slate-500 line-through' : 'text-slate-300'}`}>
                                 {item.text}
                             </span>
                             <button 
                                onClick={() => deleteJournalItem('dayGoal', item.id)}
                                className="text-slate-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                             >
                                <Trash2 size={14} />
                             </button>
                        </div>
                    ))}
                    {journal.dayGoal.length === 0 && <div className="text-slate-600 text-sm italic">Rien de prévu...</div>}
                 </div>
                 <div className="flex gap-2">
                     <input 
                        className="flex-1 bg-slate-900/50 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                        placeholder="Ajouter une tâche..."
                        onKeyDown={(e) => {
                            if(e.key === 'Enter' && e.target.value.trim()){
                                addJournalItem('dayGoal', e.target.value);
                                e.target.value = '';
                            }
                        }}
                     />
                 </div>
               </Card>
             </div>

             <Card className="h-[500px] md:h-auto bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] bg-slate-800 border-yellow-900/30 flex flex-col">
                <div className="flex items-center gap-2 mb-4 text-yellow-500 font-bold text-sm uppercase tracking-wide">
                   <Scroll size={16} /> Journal de Bord
                 </div>
                <textarea 
                  className="flex-1 w-full bg-slate-900/80 rounded-xl border border-slate-700 p-4 text-slate-300 focus:border-yellow-500/50 focus:outline-none resize-none leading-relaxed font-mono text-sm"
                  placeholder="Capitaine, voici le rapport du jour..."
                  value={journal.notes}
                  onChange={(e) => setJournal({...journal, notes: e.target.value})}
                />
             </Card>
          </div>
        )}

        {/* --- ONGLET 3: VISION (Map) --- */}
        {activeTab === 'vision' && (
          <div className="space-y-8 animate-in fade-in duration-500 pb-10">
            
            {/* Timeline Boss Fight */}
            <div className="bg-slate-800/80 rounded-2xl p-1 overflow-hidden border border-slate-700 shadow-lg relative">
               
               {/* BANDEAU COMPTE À REBOURS (Affiché uniquement si event important) */}
               {nextImportantEvent && (
                 <div className="bg-gradient-to-r from-red-900/80 via-purple-900/80 to-slate-900/80 border-b border-red-500/30 p-3 flex justify-center items-center gap-4 animate-in slide-in-from-top-4">
                    <div className="flex items-center gap-2 text-red-400 font-bold uppercase tracking-wider text-xs md:text-sm">
                      <Clock size={16} /> Prochain Événement Important
                    </div>
                    <div className="flex items-center gap-2">
                       <span className="text-white font-bold text-sm">{nextImportantEvent.title}</span>
                       <span className="bg-red-600 text-white px-2 py-0.5 rounded text-xs font-mono font-bold">
                         J-{Math.ceil((new Date(nextImportantEvent.date) - new Date(todayStr)) / (1000 * 60 * 60 * 24))}
                       </span>
                    </div>
                 </div>
               )}

               <div className="flex items-center justify-between p-4 bg-slate-800/50 border-b border-slate-700/50">
                  <h2 className="font-bold text-white flex items-center gap-2"><Map className="text-purple-400"/> Frise Chronologique</h2>
                  
                  {/* Bouton pour ouvrir le Modal */}
                  <button 
                    onClick={() => setShowEventModal(true)} 
                    className="bg-purple-600 hover:bg-purple-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-colors shadow-lg shadow-purple-500/20"
                  >
                    + Ajouter Événement
                  </button>
               </div>

               {/* Conteneur de défilement avec hauteur fixe pour éviter les coupures */}
               <div className="overflow-x-auto custom-scrollbar">
                   <div className="relative min-w-[800px] h-[350px] flex items-center px-12">
                      {/* Ligne du temps (Centrée absolument) */}
                      <div className="absolute top-1/2 left-0 right-0 h-1 bg-slate-700 rounded-full transform -translate-y-1/2 mx-4" />
                      
                      {/* Conteneur des points (Flex row) */}
                      <div className="flex justify-start gap-32 relative z-10 w-full px-8">
                        {events.map((evt, i) => {
                          const isPast = new Date(evt.date) < new Date(todayStr);
                          const daysLeft = Math.ceil((new Date(evt.date) - new Date(todayStr)) / (1000 * 60 * 60 * 24));
                          const isTop = i % 2 === 0; // Alternance Haut/Bas
                          const isImportant = evt.tag === 'Important';

                          return (
                            <div key={evt.id} className="relative flex flex-col items-center group shrink-0">
                               {/* Point sur la ligne */}
                               <div className={`z-10 w-5 h-5 rounded-full border-4 transition-all duration-300 ${
                                 isPast 
                                  ? 'bg-slate-600 border-slate-700' 
                                  : isImportant 
                                    ? 'bg-red-500 border-slate-800 shadow-[0_0_20px_#ef4444] scale-125' 
                                    : 'bg-purple-500 border-slate-800 shadow-[0_0_15px_#a855f7] scale-110'
                               }`} />
                               
                               {/* Carte Événement (Position absolue) */}
                               <div className={`absolute w-48 p-4 bg-slate-900 border rounded-xl text-center transition-all duration-300 hover:scale-105 hover:z-50 shadow-xl ${
                                 isTop ? 'bottom-8 mb-4' : 'top-8 mt-4'
                               } ${isImportant ? 'border-red-500/50 shadow-red-900/20' : 'border-slate-700 hover:border-purple-500'}`}>
                                  
                                  {/* Flèche CSS */}
                                  <div className={`absolute left-1/2 -translate-x-1/2 w-4 h-4 bg-slate-900 border-l border-b transform rotate-45 ${
                                    isTop ? '-bottom-2 border-t-0 border-r-0' : '-top-2 border-l-0 border-b-0 border-t border-r'
                                  } ${isImportant ? 'border-red-500/50' : 'border-slate-700'}`} />

                                  <div className="flex justify-center mb-1">
                                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${
                                      isImportant 
                                        ? 'bg-red-500/10 text-red-400 border-red-500/20' 
                                        : 'bg-purple-500/10 text-purple-400 border-purple-500/20'
                                    }`}>
                                      {evt.tag}
                                    </span>
                                  </div>
                                  <div className="font-bold text-white text-sm truncate mb-1">{evt.title}</div>
                                  <div className="text-xs text-slate-500 font-mono">{new Date(evt.date).toLocaleDateString()}</div>
                                  
                                  {!isPast && (
                                    <div className={`mt-2 text-xs font-bold text-white rounded-lg py-1 px-2 shadow-inner ${
                                      isImportant ? 'bg-gradient-to-r from-red-600 to-orange-600' : 'bg-gradient-to-r from-purple-600 to-indigo-600'
                                    }`}>
                                      J - {daysLeft}
                                    </div>
                                  )}
                                  
                                  <button 
                                      onClick={(e) => { e.stopPropagation(); setEvents(events.filter(ev => ev.id !== evt.id)); }}
                                      className="absolute -top-2 -right-2 bg-slate-800 text-slate-400 p-1.5 rounded-full hover:text-red-400 hover:bg-slate-700 border border-slate-600 opacity-0 group-hover:opacity-100 transition-opacity"
                                      title="Supprimer"
                                  >
                                      <Trash2 size={12} />
                                  </button>
                               </div>
                            </div>
                          );
                        })}
                        {events.length === 0 && (
                            <div className="absolute top-12 left-1/2 -translate-x-1/2 text-slate-500 italic text-sm text-center">
                                <p>Ta carte est vide...</p>
                                <p className="text-xs mt-1">Ajoute un événement pour commencer l'aventure !</p>
                            </div>
                        )}
                      </div>
                   </div>
               </div>
            </div>

            {/* Arbre de Compétences (Vision) */}
            <div className="grid md:grid-cols-3 gap-6">
               {[
                 { key: 'short', label: 'Objectifs Court Terme', icon: Zap, color: 'text-blue-400', border: 'border-blue-500/30' },
                 { key: 'medium', label: 'Objectifs Moyen Terme', icon: Star, color: 'text-purple-400', border: 'border-purple-500/30' },
                 { key: 'long', label: 'Vision Long Terme', icon: Trophy, color: 'text-yellow-400', border: 'border-yellow-500/30' }
               ].map((item) => (
                 <div key={item.key} className={`bg-slate-800 p-6 rounded-2xl border ${item.border} hover:bg-slate-800/80 transition-colors`}>
                   <h3 className={`font-bold ${item.color} mb-4 flex items-center gap-2`}>
                     <item.icon size={18} /> {item.label}
                   </h3>
                   <textarea 
                     className="w-full h-40 bg-slate-900/50 rounded-lg border border-slate-700/50 p-3 text-sm text-slate-300 focus:outline-none focus:ring-1 focus:ring-slate-500 resize-none"
                     placeholder="Débloquer cette compétence..."
                     value={vision[item.key]}
                     onChange={(e) => setVision({...vision, [item.key]: e.target.value})}
                   />
                 </div>
               ))}
            </div>

          </div>
        )}
      </main>

      {/* Mobile Nav Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 w-full bg-slate-900/90 backdrop-blur border-t border-slate-800 px-6 py-4 flex justify-between items-center z-50 pb-safe">
        {[
          { id: 'tracker', icon: Zap, label: 'Quêtes' },
          { id: 'journal', icon: Scroll, label: 'Journal' },
          { id: 'vision', icon: Map, label: 'Carte' },
        ].map(item => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`flex flex-col items-center gap-1 transition-colors ${
              activeTab === item.id ? 'text-indigo-400' : 'text-slate-500'
            }`}
          >
            <item.icon size={24} strokeWidth={activeTab === item.id ? 2.5 : 2} />
            <span className="text-[10px] font-bold">{item.label}</span>
          </button>
        ))}
      </nav>

      {/* Modal pour ajouter un événement */}
      {showEventModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <div className="bg-slate-900 border border-slate-700 w-full max-w-md p-6 rounded-2xl shadow-2xl relative animate-in zoom-in duration-200">
                <button 
                    onClick={() => setShowEventModal(false)}
                    className="absolute top-4 right-4 text-slate-500 hover:text-white"
                >
                    <X size={24} />
                </button>
                
                <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                    <Map className="text-purple-500"/> Nouvel Événement
                </h3>
                
                <form onSubmit={handleAddEvent} className="space-y-4">
                    <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Titre de la quête</label>
                        <input 
                            autoFocus
                            type="text" 
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-white focus:border-purple-500 outline-none"
                            placeholder="Ex: Boss de Fin d'Année"
                            value={newEvent.title}
                            onChange={e => setNewEvent({...newEvent, title: e.target.value})}
                        />
                    </div>
                     <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Date limite</label>
                        <input 
                            type="date" 
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-white focus:border-purple-500 outline-none [color-scheme:dark]"
                            value={newEvent.date}
                            onChange={e => setNewEvent({...newEvent, date: e.target.value})}
                        />
                    </div>
                     <div>
                        <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Type</label>
                        <select 
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-white focus:border-purple-500 outline-none"
                            value={newEvent.tag}
                            onChange={e => setNewEvent({...newEvent, tag: e.target.value})}
                        >
                            <option>Important</option>
                            <option>Quête</option>
                            <option>Boss</option>
                            <option>Event</option>
                            <option>Loot</option>
                        </select>
                    </div>
                    
                    <div className="pt-4 flex gap-3">
                        <button 
                            type="button"
                            onClick={() => setShowEventModal(false)}
                            className="flex-1 py-3 rounded-xl font-bold text-slate-400 hover:bg-slate-800 transition-colors"
                        >
                            Annuler
                        </button>
                        <button 
                            type="submit"
                            className="flex-1 py-3 rounded-xl font-bold bg-purple-600 text-white hover:bg-purple-500 shadow-lg shadow-purple-900/20 transition-all active:scale-95"
                        >
                            Ajouter sur la Carte
                        </button>
                    </div>
                </form>
            </div>
        </div>
      )}

    </div>
  );
}