import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Save, History, Search, Target, Download, Calendar, Filter, Users, TrendingUp, TrendingDown, CheckCircle, Lock, LogOut, Plus, Trash2, Edit2, Settings } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import * as XLSX from 'xlsx';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer } from 'recharts';


import { supabase } from '../lib/supabase';
import { getLocalDateString } from '../lib/dateUtils';
import { verifyPassword } from '../lib/security';
import FormHeader from './FormHeader';

const DEFAULT_VENDEDORES = [
  'Ana Lucia Marroquin',
  'Danny Perez',
  'Elias Quiej',
  'Elio Caceros',
  'Erick Curley',
  'Estuardo Cordova',
  'Jessica Noriega',
  'Josue Aguilar',
  'Karina Pineda',
  'Klissman Hernandez',
  'Wally Natareno'
].sort();

const DEFAULT_EQUIPOS = [
  { id: 1, name: 'Equipo 1', meta: 61842, members: ['Elias Quiej', 'Elba Guerra', 'Elio Caceros'] },
  { id: 2, name: 'Equipo 2', meta: 56579, members: ['Karina Pineda', 'Danny Perez', 'Katherine Cardona'] },
  { id: 3, name: 'Equipo 3', meta: 59211, members: ['Ana Lucia Marroquin', 'Klissman Hernandez', 'Patty Mendez'] },
  { id: 4, name: 'Equipo 4', meta: 59211, members: ['Damaris Cartagena', 'Erick Curley', 'Estuardo Cordova', 'Josue Aguilar'] },
  { id: 5, name: 'Equipo 5', meta: 59211, members: ['Wally Natareno', 'Yosmin Perez', 'Jessica Noriega'] }
];

const DEFAULT_PUNTOS = [
  { id: 'puntoInicio', timeId: 'horaInicio', label: 'Inicio' },
  { id: 'puntoMedio', timeId: 'horaMedio', label: 'Medio Día' },
  { id: 'puntoFin', timeId: 'horaFin', label: 'Fin' }
];

const INITIAL_RECORD = {
  puntoInicio: false,
  horaInicio: '',
  puntoMedio: false,
  horaMedio: '',
  puntoFin: false,
  horaFin: '',
  reporteDiario: false,
  publicacion: false,
  devoluciones: '',
  ventas: '',
  cobros: '',
  observaciones: ''
};

export default function DailySupervisionForm({ currentUser = null, autoAuth = true, hideLogout = false }) {
  const [currentDate, setCurrentDate] = useState(() => getLocalDateString());
  const [records, setRecords] = useState({});
  const [history, setHistory] = useState([]);
  const [activeTab, setActiveTab] = useState('ingreso');
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');
  const [filterVendor, setFilterVendor] = useState('');

  const [vendedores, setVendedores] = useState([]);
  const [newVendorName, setNewVendorName] = useState('');
  const [equipos, setEquipos] = useState([]);
  const [puntos, setPuntos] = useState([]);
  const [newPuntoLabel, setNewPuntoLabel] = useState('');
  const [activeSettingsTab, setActiveSettingsTab] = useState('vendedores');
  const [showControlPanel, setShowControlPanel] = useState(false);

  const [isAuthenticated, setIsAuthenticated] = useState(() => Boolean(autoAuth || currentUser?.role === 'admin'));
  const [passwordInput, setPasswordInput] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const auth = localStorage.getItem('formAuth_0lam');
    if (auth === 'true' || autoAuth || currentUser?.role === 'admin') {
      setIsAuthenticated(true);
    }
  }, [autoAuth, currentUser]);

  const handleLogin = (e) => {
    e.preventDefault();
    if (verifyPassword(passwordInput, null, 'admin')) {
      setIsAuthenticated(true);
      localStorage.setItem('formAuth_0lam', 'true');
      setError('');
    } else {
      setError('Contraseña incorrecta');
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    localStorage.removeItem('formAuth_0lam');
    setPasswordInput('');
  };

  // Load from LocalStorage on mount
  useEffect(() => {
    const savedVendedores = localStorage.getItem('supervisionVendedores');
    let loadedVendedores = DEFAULT_VENDEDORES;
    if (savedVendedores) {
      try { loadedVendedores = JSON.parse(savedVendedores); } catch (e) {}
    }
    setVendedores(loadedVendedores);

    const savedEquipos = localStorage.getItem('supervisionEquipos');
    let loadedEquipos = DEFAULT_EQUIPOS;
    if (savedEquipos) {
      try { loadedEquipos = JSON.parse(savedEquipos); } catch (e) {}
    }
    setEquipos(loadedEquipos);

    const savedPuntos = localStorage.getItem('supervisionPuntos');
    let loadedPuntos = DEFAULT_PUNTOS;
    if (savedPuntos) {
      try { loadedPuntos = JSON.parse(savedPuntos); } catch (e) {}
    }
    setPuntos(loadedPuntos);

    const savedHistory = localStorage.getItem('dailySupervisionHistory');
    let loadedHistory = [];
    if (savedHistory) {
      try {
        loadedHistory = JSON.parse(savedHistory);
        setHistory(loadedHistory);
      } catch (e) {
        console.error('Error loading history', e);
      }
    }

    const fetchSupabaseHistory = async () => {
      try {
        const allCloudRows = [];
        const pageSize = 1000;
        let from = 0;
        let hasMore = true;

        while (hasMore) {
          const { data, error } = await supabase
            .from('daily_supervision_history')
            .select('id, date, vendor_name, supervision_data, created_at')
            .eq('vendor_name', 'DAILY_SUPERVISION_RECORD')
            .order('date', { ascending: false })
            .range(from, from + pageSize - 1);

          if (error) throw error;
          if (!Array.isArray(data) || data.length === 0) {
            hasMore = false;
            break;
          }
          allCloudRows.push(...data);
          if (data.length < pageSize) {
            hasMore = false;
          } else {
            from += pageSize;
          }
        }

        const supabaseHistory = allCloudRows
          .map((row) => {
            const payload = row?.supervision_data;
            if (!payload || typeof payload !== 'object' || !payload.date) return null;
            return {
              ...payload,
              id: payload.id || String(row.id),
              cloudRowId: row.id
            };
          })
          .filter(Boolean);

        // Fusionar registros de la nube con cualquier registro local aún no subido
        const cloudDates = new Set(supabaseHistory.map((h) => h.date));
        const localOnly = Array.isArray(loadedHistory)
          ? loadedHistory.filter((h) => h && h.date && !cloudDates.has(h.date))
          : [];
        const mergedHistory = [...supabaseHistory, ...localOnly].sort((a, b) =>
          String(b.date || '').localeCompare(String(a.date || ''))
        );

        setHistory(mergedHistory);
        localStorage.setItem('dailySupervisionHistory', JSON.stringify(mergedHistory));

        const todayStr = getLocalDateString();
        const existingEntry = mergedHistory.find((h) => h.date === todayStr);
        if (existingEntry && existingEntry.records) {
          const mergedRecords = { ...existingEntry.records };
          loadedVendedores.forEach((v) => {
            if (!mergedRecords[v]) mergedRecords[v] = { ...INITIAL_RECORD };
          });
          setRecords(mergedRecords);
        }
      } catch (err) {
        console.error('Error fetching from Supabase:', err);
      }
    };
    fetchSupabaseHistory();

    const todayStr = getLocalDateString();
    const existingEntry = loadedHistory.find(h => h.date === todayStr);

    if (existingEntry) {
      setRecords(existingEntry.records);
    } else {
      const savedDraft = localStorage.getItem('dailySupervisionDraft');
      if (savedDraft) {
        try {
          const parsed = JSON.parse(savedDraft);
          // Ensure all loaded vendors have an initial record if missing
          loadedVendedores.forEach(v => {
            if (!parsed[v]) parsed[v] = { ...INITIAL_RECORD };
          });
          setRecords(parsed);
        } catch (e) {
          console.error('Error loading draft', e);
        }
      } else {
        const init = {};
        loadedVendedores.forEach(v => init[v] = { ...INITIAL_RECORD });
        setRecords(init);
      }
    }
  }, []);

  // Save draft to LocalStorage
  useEffect(() => {
    if (records && Object.keys(records).length > 0) {
      localStorage.setItem('dailySupervisionDraft', JSON.stringify(records));
    }
  }, [records]);

  // Save vendedores
  useEffect(() => {
    if (vendedores.length > 0) {
      localStorage.setItem('supervisionVendedores', JSON.stringify(vendedores));
    }
  }, [vendedores]);

  useEffect(() => {
    if (equipos.length > 0) {
      localStorage.setItem('supervisionEquipos', JSON.stringify(equipos));
    }
  }, [equipos]);

  useEffect(() => {
    if (puntos.length > 0) {
      localStorage.setItem('supervisionPuntos', JSON.stringify(puntos));
    }
  }, [puntos]);

  const handleMetaChange = (equipoId, newMeta) => {
    const updated = equipos.map(eq => 
      eq.id === equipoId ? { ...eq, meta: parseFloat(newMeta) || 0 } : eq
    );
    setEquipos(updated);
  };

  const handleAddPunto = () => {
    if (newPuntoLabel.trim()) {
      const newId = `punto_${Date.now()}`;
      setPuntos([...puntos, { id: newId, timeId: `hora_${newId}`, label: newPuntoLabel.trim() }]);
      setNewPuntoLabel('');
    }
  };

  const handleRemovePunto = (id) => {
    if (window.confirm('¿Está seguro de eliminar este punto de encuentro?')) {
      setPuntos(puntos.filter(p => p.id !== id));
    }
  };

  const handleEditPuntoLabel = (id, newLabel) => {
    setPuntos(puntos.map(p => p.id === id ? { ...p, label: newLabel } : p));
  };

  const handleAddVendor = () => {
    if (newVendorName.trim() && !vendedores.includes(newVendorName.trim())) {
      const updated = [...vendedores, newVendorName.trim()].sort();
      setVendedores(updated);
      setRecords(prev => ({ ...prev, [newVendorName.trim()]: { ...INITIAL_RECORD } }));
      setNewVendorName('');
    }
  };

  const handleRemoveVendor = (vendorToRemove) => {
    if (window.confirm(`¿Está seguro de eliminar al vendedor ${vendorToRemove}?`)) {
      const updated = vendedores.filter(v => v !== vendorToRemove);
      setVendedores(updated);
    }
  };

  const handleDateChange = (e) => {
    const newDate = e.target.value;
    setCurrentDate(newDate);
    const existingEntry = history.find(h => h.date === newDate);
    if (existingEntry) {
      // Merge with current vendors list in case new ones were added
      const mergedRecords = { ...existingEntry.records };
      vendedores.forEach(v => {
        if (!mergedRecords[v]) mergedRecords[v] = { ...INITIAL_RECORD };
      });
      setRecords(mergedRecords);
    } else {
      const init = {};
      vendedores.forEach(v => init[v] = { ...INITIAL_RECORD });
      setRecords(init);
    }
  };

  const handleRecordChange = (vendedor, field, value) => {
    setRecords(prev => ({
      ...prev,
      [vendedor]: {
        ...(prev[vendedor] || INITIAL_RECORD),
        [field]: value
      }
    }));
  };

  const isUpdating = history.some(h => h.date === currentDate);

  const handleSaveToHistory = async () => {
    const existingRecordIndex = history.findIndex(h => h.date === currentDate);
    let newHistory;
    
    // Only save records for currently active vendors
    const recordsToSave = {};
    vendedores.forEach(v => {
      recordsToSave[v] = records[v] || { ...INITIAL_RECORD };
    });

    try {
      let entryToSave;
      if (existingRecordIndex !== -1) {
        entryToSave = {
          ...history[existingRecordIndex],
          tipo: 'daily_supervision_record',
          date: currentDate,
          timestamp: new Date().toISOString(),
          records: recordsToSave,
          puntos: puntos
        };
      } else {
        entryToSave = {
          id: Date.now().toString(),
          tipo: 'daily_supervision_record',
          date: currentDate,
          timestamp: new Date().toISOString(),
          records: recordsToSave,
          puntos: puntos
        };
      }

      // Buscar fila existente en Supabase para esa fecha
      let cloudId = entryToSave.cloudRowId || null;
      if (!cloudId) {
        const { data: existingRows, error: findErr } = await supabase
          .from('daily_supervision_history')
          .select('id')
          .eq('vendor_name', 'DAILY_SUPERVISION_RECORD')
          .eq('date', currentDate)
          .limit(1);
        if (findErr) throw findErr;
        if (existingRows && existingRows.length > 0) {
          cloudId = existingRows[0].id;
        }
      }

      if (cloudId) {
        const { data: updatedRow, error: updErr } = await supabase
          .from('daily_supervision_history')
          .update({
            date: currentDate,
            vendor_name: 'DAILY_SUPERVISION_RECORD',
            supervision_data: entryToSave
          })
          .eq('id', cloudId)
          .select('id')
          .single();
        if (updErr) throw updErr;
        entryToSave.cloudRowId = updatedRow?.id || cloudId;
      } else {
        const { data: insertedRow, error: insErr } = await supabase
          .from('daily_supervision_history')
          .insert([{
            date: currentDate,
            vendor_name: 'DAILY_SUPERVISION_RECORD',
            supervision_data: entryToSave
          }])
          .select('id')
          .single();
        if (insErr) throw insErr;
        entryToSave.cloudRowId = insertedRow?.id || null;
      }

      if (existingRecordIndex !== -1) {
        newHistory = [...history];
        newHistory[existingRecordIndex] = entryToSave;
        alert('Información actualizada en Supabase y en el historial exitosamente.');
      } else {
        newHistory = [entryToSave, ...history];
        alert('Información guardada en Supabase y en el historial exitosamente.');
      }
      
      setHistory(newHistory);
      localStorage.setItem('dailySupervisionHistory', JSON.stringify(newHistory));
    } catch (error) {
      console.error('Error al guardar en Supabase:', error);
      alert('Error al sincronizar con la base de datos. Se guardó localmente: ' + (error?.message || ''));
      // Fallback a solo local si falla supabase
      if (!newHistory) {
        if (existingRecordIndex !== -1) {
          const updatedEntry = {
            ...history[existingRecordIndex],
            tipo: 'daily_supervision_record',
            timestamp: new Date().toISOString(),
            records: recordsToSave,
            puntos: puntos
          };
          newHistory = [...history];
          newHistory[existingRecordIndex] = updatedEntry;
        } else {
          const newEntry = {
            id: Date.now().toString(),
            tipo: 'daily_supervision_record',
            date: currentDate,
            timestamp: new Date().toISOString(),
            records: recordsToSave,
            puntos: puntos
          };
          newHistory = [newEntry, ...history];
        }
      }
      setHistory(newHistory);
      localStorage.setItem('dailySupervisionHistory', JSON.stringify(newHistory));
    }
  };

  const handleExportExcel = (dataToExport, fileName) => {
    const rows = [];
    const exportPuntos = dataToExport.puntos || DEFAULT_PUNTOS;
    
    Object.entries(dataToExport.records || {}).forEach(([vendedor, data]) => {
      const row = {
        'Fecha': dataToExport.date,
        'Vendedor': vendedor,
      };
      
      exportPuntos.forEach(p => {
        row[`Punto ${p.label}`] = data[p.id] ? 'Sí' : 'No';
        row[`Hora ${p.label}`] = data[p.timeId] || '-';
      });
      
      row['Reporte Diario'] = data.reporteDiario ? 'Sí' : 'No';
      row['Hora Rep. Diario'] = data.horaReporteDiario || '-';
      row['Publicación Estados/Ofertas'] = data.publicacion ? 'Sí' : 'No';
      row['Devoluciones'] = data.devoluciones || '-';
      row['Ventas/Pedidos (Q)'] = parseFloat(data.ventas) || 0;
      row['Boletas/Cobros (Q)'] = parseFloat(data.cobros) || 0;
      row['Observaciones'] = data.observaciones;
      
      rows.push(row);
    });

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Supervisión');
    XLSX.writeFile(workbook, `${fileName}.xlsx`);
  };

    const handleExportFilteredExcel = () => {
    if (filteredHistory.length === 0) {
      alert('No hay datos para exportar con los filtros actuales.');
      return;
    }

    // Sheet 1: Datos del formulario
    const rowsFormulario = [];
    filteredHistory.forEach(entry => {
      const exportPuntos = entry.puntos || DEFAULT_PUNTOS;
      Object.entries(entry.records || {}).forEach(([vendedor, data]) => {
        if (filterVendor && !vendedor.toLowerCase().includes(filterVendor.toLowerCase())) return;
        
        const row = {
          'Fecha': entry.date,
          'Vendedor': vendedor,
        };
        
        exportPuntos.forEach(p => {
          row[`Punto ${p.label}`] = data[p.id] ? 'Sí' : 'No';
          row[`Hora ${p.label}`] = data[p.timeId] || '-';
        });
        
        row['Reporte Diario'] = data.reporteDiario ? 'Sí' : 'No';
        row['Hora Rep. Diario'] = data.horaReporteDiario || '-';
        row['Publicación Estados/Ofertas'] = data.publicacion ? 'Sí' : 'No';
        row['Devoluciones'] = data.devoluciones || '-';
        row['Ventas (Q)'] = parseFloat(data.ventas) || 0;
        row['Cobros (Q)'] = parseFloat(data.cobros) || 0;
        row['Observaciones'] = data.observaciones;
        
        rowsFormulario.push(row);
      });
    });

    // Sheet 2: Dashboard Equipos
    const rowsDashboard = [];
    equipos.forEach(equipo => {
      let teamVentas = 0;
      let teamCobros = 0;
      
      filteredHistory.forEach(entry => {
        equipo.members.forEach(member => {
          const rec = (entry.records || {})[member];
          if (rec) {
            teamVentas += parseFloat(rec.ventas) || 0;
            teamCobros += parseFloat(rec.cobros) || 0;
          }
        });
      });
      
      const percentage = Math.min((teamVentas / equipo.meta) * 100, 100).toFixed(1);
      
      rowsDashboard.push({
        'Equipo': equipo.name,
        'Meta (Q)': equipo.meta,
        'Total Ventas (Q)': teamVentas,
        'Total Cobros (Q)': teamCobros,
        'Cumplimiento Meta (%)': percentage + '%',
        'Integrantes': equipo.members.join(', ')
      });
    });

    const worksheetFormulario = XLSX.utils.json_to_sheet(rowsFormulario);
    const worksheetDashboard = XLSX.utils.json_to_sheet(rowsDashboard);
    
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheetFormulario, 'Datos Formulario');
    XLSX.utils.book_append_sheet(workbook, worksheetDashboard, 'Dashboard Equipos');
    
    const fileName = `Supervision_Filtrada_${filterStartDate || 'Inicio'}_a_${filterEndDate || 'Fin'}.xlsx`;
    XLSX.writeFile(workbook, fileName);
  };

  const handleDeleteRecord = async (entryId) => {
    if (!window.confirm('¿Está seguro de eliminar este registro del historial? Esta acción no se puede deshacer.')) {
      return;
    }

    try {
      const deletedEntry = history.find(h => h.id === entryId);
      const targetCloudId = deletedEntry?.cloudRowId || (Number.isFinite(Number(entryId)) && Number(entryId) < 2000000000 ? Number(entryId) : null);

      if (targetCloudId) {
        const { error } = await supabase
          .from('daily_supervision_history')
          .delete()
          .eq('id', targetCloudId);

        if (error) {
          console.error('Error al eliminar de Supabase:', error);
          alert('Hubo un error al eliminar el registro en la base de datos.');
        } else {
          console.log('Registro eliminado de Supabase exitosamente.');
        }
      } else if (deletedEntry?.date) {
        await supabase
          .from('daily_supervision_history')
          .delete()
          .eq('vendor_name', 'DAILY_SUPERVISION_RECORD')
          .eq('date', deletedEntry.date);
      }

      // Eliminar de localStorage y estado local
      const newHistory = history.filter(h => h.id !== entryId);
      setHistory(newHistory);
      localStorage.setItem('dailySupervisionHistory', JSON.stringify(newHistory));
      
      // Si el registro eliminado es el del día actual, limpiamos el formulario
      if (deletedEntry && deletedEntry.date === currentDate) {
        const init = {};
        vendedores.forEach(v => init[v] = { ...INITIAL_RECORD });
        setRecords(init);
        localStorage.removeItem('dailySupervisionDraft');
      }

      alert('Registro eliminado exitosamente.');
    } catch (err) {
      console.error('Error durante la eliminación:', err);
      alert('Error al eliminar el registro.');
    }
  };

  const filteredHistory = history.filter(h => {
    if (filterStartDate && h.date < filterStartDate) return false;
    if (filterEndDate && h.date > filterEndDate) return false;
    return true;
  });

  // Calculate chart data based on filtered history
  const chartData = filteredHistory.map(entry => {
    let totalVentas = 0;
    let totalCobros = 0;
    Object.values(entry.records || {}).forEach(data => {
      totalVentas += parseFloat(data.ventas) || 0;
      totalCobros += parseFloat(data.cobros) || 0;
    });
    return {
      fecha: entry.date,
      Ventas: totalVentas,
      Cobros: totalCobros
    };
  }).reverse(); // chronological order usually left to right


  if (!isAuthenticated) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-4">
        <Card className="w-full max-w-md shadow-lg border-blue-200 bg-white text-slate-950">
          <CardHeader className="bg-blue-50 border-b border-blue-100 text-center rounded-t-xl">
            <div className="mx-auto bg-blue-700 w-12 h-12 flex items-center justify-center rounded-full mb-4 shadow-md">
              <Lock className="w-6 h-6 text-white" />
            </div>
            <CardTitle className="text-2xl text-blue-950 font-bold">Acceso Restringido</CardTitle>
            <CardDescription className="text-blue-900 font-medium">
              Ingrese la contraseña para acceder a este formulario
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6 bg-white text-slate-950">
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Input
                  type="password"
                  placeholder="Contraseña"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="w-full text-center text-lg bg-white text-slate-950 border-slate-400 font-semibold placeholder:text-slate-500"
                  autoFocus
                />
                {error && <p className="text-red-700 text-sm text-center font-semibold">{error}</p>}
              </div>
              <Button type="submit" className="w-full bg-blue-700 hover:bg-blue-800 text-white font-bold shadow-md transition-all">
                Ingresar
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 sm:p-6 space-y-6 max-w-[95%] xl:max-w-7xl bg-white text-slate-950 rounded-2xl shadow-sm border border-slate-200">
      <FormHeader 
        title="SUPERVISIÓN DIARIA" 
        subtitle="Control diario de ventas, cobros y metas por equipo" 
        logoSize="small" 
      />
      <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-slate-50 text-slate-950 p-6 rounded-xl shadow-sm border border-slate-200">
        <div>
          <h2 className="text-2xl font-bold text-slate-950 flex items-center gap-2">
            <Target className="w-6 h-6 text-blue-700" />
            Supervisión Diaria - Droguería El Olam
          </h2>
          <p className="text-slate-800 font-medium mt-1">Droguería El Olam • Atención, Servicio y Calidad</p>
        </div>
        <div className="flex items-center gap-2">
          <Input
            type="date"
            value={currentDate}
            onChange={handleDateChange}
            className="w-44 bg-white text-slate-950 border-slate-400 font-semibold"
          />
          {!hideLogout && (
            <Button variant="outline" onClick={handleLogout} className="border-red-300 bg-white text-red-700 font-semibold hover:bg-red-50 hover:text-red-800">
              <LogOut className="w-4 h-4 mr-2" />
              Salir
            </Button>
          )}
          <Button onClick={handleSaveToHistory} className="bg-blue-700 hover:bg-blue-800 text-white font-bold">
            <Save className="w-4 h-4 mr-2" />
            {isUpdating ? 'Actualizar' : 'Guardar'}
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3 bg-slate-200 text-slate-900 p-1 rounded-xl border border-slate-300 h-auto">
          <TabsTrigger value="ingreso" className="rounded-lg py-2 text-slate-900 font-bold data-[state=active]:bg-white data-[state=active]:text-blue-950 data-[state=active]:shadow-sm">Ingreso de Datos</TabsTrigger>
          <TabsTrigger value="dashboard" className="rounded-lg py-2 text-slate-900 font-bold data-[state=active]:bg-white data-[state=active]:text-blue-950 data-[state=active]:shadow-sm">Dashboard de Equipos</TabsTrigger>
          <TabsTrigger value="historial" className="rounded-lg py-2 text-slate-900 font-bold data-[state=active]:bg-white data-[state=active]:text-blue-950 data-[state=active]:shadow-sm">Historial</TabsTrigger>
        </TabsList>

        <TabsContent value="ingreso" className="mt-6 space-y-4">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
            <div className="flex justify-end mb-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowControlPanel(!showControlPanel)}
                className="flex items-center gap-2 text-slate-950 border-slate-400 bg-white hover:bg-slate-100 font-semibold"
              >
                <Settings className="w-4 h-4" />
                Panel de Control de Vendedores
              </Button>
            </div>
            
            <AnimatePresence>
              {showControlPanel && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }} 
                  animate={{ height: 'auto', opacity: 1 }} 
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden mb-4"
                >
                  <Card className="border border-blue-200 bg-blue-50 text-slate-950">
                    <CardHeader className="py-4 pb-0">
                      <CardTitle className="text-lg text-slate-950 font-bold flex items-center gap-2">
                        <Settings className="w-5 h-5 text-blue-700" />
                        Panel de Configuración
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="py-4 text-slate-950">
                      <Tabs value={activeSettingsTab} onValueChange={setActiveSettingsTab} className="w-full">
                        <TabsList className="grid w-full grid-cols-3 bg-white text-slate-900 border border-slate-300 mb-4 h-auto p-1">
                          <TabsTrigger value="vendedores" className="text-slate-900 font-semibold data-[state=active]:bg-blue-700 data-[state=active]:text-white">Vendedores</TabsTrigger>
                          <TabsTrigger value="puntos" className="text-slate-900 font-semibold data-[state=active]:bg-blue-700 data-[state=active]:text-white">Puntos de Encuentro</TabsTrigger>
                          <TabsTrigger value="metas" className="text-slate-900 font-semibold data-[state=active]:bg-blue-700 data-[state=active]:text-white">Metas de Equipos</TabsTrigger>
                        </TabsList>
                        
                        <TabsContent value="vendedores" className="space-y-4">
                          <div className="flex items-center gap-3">
                            <Input
                              placeholder="Nombre del nuevo vendedor..."
                              value={newVendorName}
                              onChange={(e) => setNewVendorName(e.target.value)}
                              className="max-w-xs bg-white text-slate-950 border-slate-400 font-medium placeholder:text-slate-500"
                              onKeyDown={(e) => { if (e.key === 'Enter') handleAddVendor() }}
                            />
                            <Button onClick={handleAddVendor} className="bg-blue-700 hover:bg-blue-800 text-white font-semibold">
                              <Plus className="w-4 h-4 mr-1" /> Agregar
                            </Button>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {vendedores.map((v, i) => (
                              <div key={`v-${v}-${i}`} className="bg-white text-slate-950 font-semibold border border-slate-300 shadow-sm rounded-full px-3 py-1 text-sm flex items-center gap-2">
                                <span>{v}</span>
                                <button onClick={() => handleRemoveVendor(v)} className="text-red-600 hover:text-red-800 transition-colors">
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </TabsContent>

                        <TabsContent value="puntos" className="space-y-4">
                          <div className="flex items-center gap-3">
                            <Input
                              placeholder="Nuevo punto de encuentro..."
                              value={newPuntoLabel}
                              onChange={(e) => setNewPuntoLabel(e.target.value)}
                              className="max-w-xs bg-white text-slate-950 border-slate-400 font-medium placeholder:text-slate-500"
                              onKeyDown={(e) => { if (e.key === 'Enter') handleAddPunto() }}
                            />
                            <Button onClick={handleAddPunto} className="bg-blue-700 hover:bg-blue-800 text-white font-semibold">
                              <Plus className="w-4 h-4 mr-1" /> Agregar
                            </Button>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            {puntos.map((p, i) => (
                              <div key={`p1-${p.id}-${i}`} className="bg-white border border-slate-300 shadow-sm rounded-lg px-3 py-2 flex items-center gap-2">
                                <Input
                                  value={p.label}
                                  onChange={(e) => handleEditPuntoLabel(p.id, e.target.value)}
                                  className="h-8 text-sm bg-white text-slate-950 border-slate-300 font-semibold"
                                />
                                <button onClick={() => handleRemovePunto(p.id)} className="text-red-600 hover:text-red-800 transition-colors flex-shrink-0">
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </TabsContent>

                        <TabsContent value="metas" className="space-y-4">
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {equipos.map((eq, i) => (
                              <div key={`eq1-${eq.id}-${i}`} className="bg-white border border-slate-300 shadow-sm rounded-lg p-3 text-slate-950">
                                <div className="flex justify-between items-center mb-2">
                                  <span className="font-bold text-slate-950">{eq.name}</span>
                                  <span className="text-xs font-semibold text-slate-800 bg-slate-200 px-2 py-1 rounded-full">{eq.members.length} integrantes</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="text-slate-900 font-bold">Q</span>
                                  <Input
                                    type="number"
                                    value={eq.meta}
                                    onChange={(e) => handleMetaChange(eq.id, e.target.value)}
                                    className="h-8 bg-white text-slate-950 border-slate-300 font-semibold"
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                        </TabsContent>
                      </Tabs>
                    </CardContent>
                  </Card>
                </motion.div>
              )}
            </AnimatePresence>

            <Card className="bg-white text-slate-950 border border-slate-200 shadow-sm overflow-hidden">
              <CardContent className="p-0 overflow-x-auto bg-white text-slate-950">
                <div className="min-w-[1300px]">
                  <table className="w-full text-sm text-left text-slate-950">
                    <thead className="bg-slate-200 text-slate-950 font-bold border-y border-slate-300">
                      <tr>
                        <th className="px-4 py-3 sticky left-0 bg-slate-200 text-slate-950 z-10 w-48 shadow-[1px_0_0_0_#cbd5e1]">Vendedor</th>
                        {puntos.map((p, i) => (
                          <th key={`th1-${p.id}-${i}`} className="px-2 py-3 text-center text-slate-950">{p.label}</th>
                        ))}
                        <th className="px-2 py-3 text-center text-slate-950">Reporte Diario</th>
                        <th className="px-2 py-3 text-center text-slate-950">Publicación de Estados/Ofertas</th>
                        <th className="px-2 py-3 text-center text-slate-950">Devoluciones</th>
                        <th className="px-4 py-3 text-right text-slate-950">Ventas (Q)</th>
                        <th className="px-4 py-3 text-right text-slate-950">Cobros (Q)</th>
                        <th className="px-4 py-3 text-slate-950">Observaciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white text-slate-950">
                      {vendedores.map((vendedor, i) => {
                        const rec = records[vendedor] || INITIAL_RECORD;
                        return (
                          <tr key={`tr1-${vendedor}-${i}`} className="hover:bg-slate-50 transition-colors">
                            <td className="px-4 py-3 font-bold text-slate-950 sticky left-0 bg-white z-10 shadow-[1px_0_0_0_#cbd5e1]">
                              {vendedor}
                            </td>
                            {puntos.map((p, pIndex) => (
                              <td key={`td1-${vendedor}-${p.id}-${pIndex}`} className="px-2 py-3">
                                <div className="flex flex-col items-center gap-1">
                                  <Checkbox
                                    checked={!!rec[p.id]}
                                    onCheckedChange={(c) => handleRecordChange(vendedor, p.id, c)}
                                    className="border-slate-700 bg-white data-[state=checked]:bg-blue-700 data-[state=checked]:text-white"
                                  />
                                  <Input
                                    type="time"
                                    className="w-24 text-xs h-8 px-2 bg-white text-slate-950 border-slate-300 font-semibold"
                                    value={rec[p.timeId] || ''}
                                    onChange={(e) => handleRecordChange(vendedor, p.timeId, e.target.value)}
                                  />
                                </div>
                              </td>
                            ))}
                            <td className="px-2 py-3">
                              <div className="flex flex-col items-center gap-1">
                                <Checkbox
                                  checked={rec.reporteDiario}
                                  onCheckedChange={(c) => handleRecordChange(vendedor, 'reporteDiario', c)}
                                  className="border-slate-700 bg-white data-[state=checked]:bg-blue-700 data-[state=checked]:text-white"
                                />
                                <Input
                                  type="time"
                                  className="w-24 text-xs h-8 px-2 bg-white text-slate-950 border-slate-300 font-semibold"
                                  value={rec.horaReporteDiario || ''}
                                  onChange={(e) => handleRecordChange(vendedor, 'horaReporteDiario', e.target.value)}
                                />
                              </div>
                            </td>
                            <td className="px-2 py-3 text-center align-top pt-5">
                              <Checkbox
                                checked={rec.publicacion}
                                onCheckedChange={(c) => handleRecordChange(vendedor, 'publicacion', c)}
                                className="border-slate-700 bg-white data-[state=checked]:bg-blue-700 data-[state=checked]:text-white"
                              />
                            </td>
                            <td className="px-2 py-3 align-top pt-3">
                              <Input
                                type="text"
                                className="w-24 h-8 text-sm bg-white text-slate-950 border-slate-300 font-semibold placeholder:text-slate-500"
                                placeholder="Cant."
                                value={rec.devoluciones || ''}
                                onChange={(e) => handleRecordChange(vendedor, 'devoluciones', e.target.value)}
                              />
                            </td>
                            <td className="px-4 py-3 align-top pt-3">
                              <Input
                                type="number"
                                className="w-28 text-right ml-auto h-8 text-sm bg-white text-slate-950 border-slate-300 font-semibold placeholder:text-slate-500"
                                placeholder="0.00"
                                value={rec.ventas || ''}
                                onChange={(e) => handleRecordChange(vendedor, 'ventas', e.target.value)}
                              />
                            </td>
                            <td className="px-4 py-3 align-top pt-3">
                              <Input
                                type="number"
                                className="w-28 text-right ml-auto h-8 text-sm bg-white text-slate-950 border-slate-300 font-semibold placeholder:text-slate-500"
                                placeholder="0.00"
                                value={rec.cobros || ''}
                                onChange={(e) => handleRecordChange(vendedor, 'cobros', e.target.value)}
                              />
                            </td>
                            <td className="px-4 py-3 align-top pt-3">
                              <Input
                                type="text"
                                className="w-full h-8 text-sm min-w-[150px] bg-white text-slate-950 border-slate-300 font-semibold placeholder:text-slate-500"
                                placeholder="Observaciones..."
                                value={rec.observaciones || ''}
                                onChange={(e) => handleRecordChange(vendedor, 'observaciones', e.target.value)}
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </TabsContent>

        <TabsContent value="dashboard" className="mt-6 space-y-6">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {equipos.map((equipo, eqIndex) => {
              // We compute based on the full members list regardless if they are active vendors or not
              const teamVentas = equipo.members.reduce((sum, member) => {
                return sum + (parseFloat(records[member]?.ventas) || 0);
              }, 0);
              const percentage = Math.min((teamVentas / equipo.meta) * 100, 100).toFixed(1);
              const isGoalReached = teamVentas >= equipo.meta;
              const deficit = isGoalReached ? 0 : equipo.meta - teamVentas;

              return (
                <Card key={`card-${equipo.id}-${eqIndex}`} className="bg-white text-slate-950 border-slate-200 shadow-sm overflow-hidden flex flex-col">
                  <div className="bg-slate-100 px-6 py-4 border-b border-slate-200 flex justify-between items-center text-slate-950">
                    <h3 className="font-bold text-slate-950 flex items-center gap-2">
                      <Users className="w-5 h-5 text-blue-700" />
                      {equipo.name}
                    </h3>
                    <div className="text-right">
                      <p className="text-xs text-slate-800 uppercase tracking-wider font-bold">Meta</p>
                      <p className="font-bold text-slate-950">Q{equipo.meta.toLocaleString('es-GT')}</p>
                    </div>
                  </div>
                  <CardContent className="p-6 flex-1 flex flex-col bg-white text-slate-950">
                    <div className="mb-6">
                      <div className="flex justify-between items-end mb-2">
                        <div>
                          <p className="text-sm font-semibold text-slate-800">Ventas Actuales</p>
                          <p className={`text-2xl font-bold ${isGoalReached ? 'text-green-800' : 'text-slate-950'}`}>
                            Q{teamVentas.toLocaleString('es-GT', {minimumFractionDigits: 2})}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${isGoalReached ? 'bg-green-100 text-green-900' : 'bg-blue-100 text-blue-900'}`}>
                            {percentage}%
                          </span>
                        </div>
                      </div>
                      <Progress value={parseFloat(percentage)} className="h-2 bg-slate-200 [&>div]:bg-blue-700" />
                      
                      {!isGoalReached ? (
                        <p className="text-xs font-semibold text-red-700 mt-2 flex items-center gap-1">
                          <TrendingDown className="w-3 h-3" />
                          Déficit: Q{deficit.toLocaleString('es-GT', {minimumFractionDigits: 2})}
                        </p>
                      ) : (
                        <p className="text-xs font-semibold text-green-800 mt-2 flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" />
                          Meta superada por Q{(teamVentas - equipo.meta).toLocaleString('es-GT', {minimumFractionDigits: 2})}
                        </p>
                      )}
                    </div>

                    <div className="mt-auto space-y-3">
                      <p className="text-sm font-bold text-slate-950 border-b border-slate-200 pb-2">Integrantes y Aporte</p>
                      {equipo.members.map((member, mIndex) => {
                        const memberVentas = parseFloat(records[member]?.ventas) || 0;
                        const memberAporte = teamVentas > 0 ? ((memberVentas / teamVentas) * 100).toFixed(1) : 0;
                        
                        return (
                          <div key={`member-${equipo.id}-${member}-${mIndex}`} className="flex items-center justify-between group">
                            <div className="flex items-center gap-3">
                              <Avatar className="h-8 w-8 border border-slate-300">
                                <AvatarFallback className="bg-blue-100 text-blue-950 text-xs font-bold">
                                  {member.split(' ').map(n => n[0]).join('').substring(0,2)}
                                </AvatarFallback>
                              </Avatar>
                              <span className="text-sm font-medium text-slate-900 group-hover:text-black transition-colors">{member}</span>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-bold text-slate-950">Q{memberVentas.toLocaleString('es-GT')}</p>
                              <p className="text-xs font-semibold text-slate-700">{memberAporte}%</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
          </motion.div>
        </TabsContent>

        <TabsContent value="historial" className="mt-6">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
          <Card className="bg-white text-slate-950 border-slate-200 shadow-sm">
            <CardHeader className="border-b bg-slate-100 text-slate-950">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <CardTitle className="text-slate-950 font-bold">Historial de Supervisiones</CardTitle>
                  <CardDescription className="text-slate-800 font-medium">Consulta y exporta los registros diarios guardados</CardDescription>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="relative">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-700" />
                    <Input
                      type="text"
                      placeholder="Buscar vendedor..."
                      className="pl-9 w-48 bg-white text-slate-950 border-slate-400 font-medium placeholder:text-slate-500"
                      value={filterVendor}
                      onChange={(e) => setFilterVendor(e.target.value)}
                    />
                  </div>
                  <div className="flex items-center gap-2 bg-white text-slate-950 rounded-md border border-slate-400 p-1">
                    <span className="text-xs font-bold text-slate-900 ml-2">Desde:</span>
                    <Input
                      type="date"
                      value={filterStartDate}
                      onChange={(e) => setFilterStartDate(e.target.value)}
                      className="w-32 h-8 border-none shadow-none bg-white text-slate-950 font-semibold"
                    />
                    <span className="text-xs font-bold text-slate-900">Hasta:</span>
                    <Input
                      type="date"
                      value={filterEndDate}
                      onChange={(e) => setFilterEndDate(e.target.value)}
                      className="w-32 h-8 border-none shadow-none bg-white text-slate-950 font-semibold"
                    />
                  </div>
                  <Button onClick={handleExportFilteredExcel} className="bg-green-700 hover:bg-green-800 text-white font-bold h-10 ml-2">
                    <Download className="w-4 h-4 mr-2" />
                    Exportar Todo
                  </Button>
                  {(filterStartDate || filterEndDate || filterVendor) && (
                    <Button variant="ghost" onClick={() => { setFilterStartDate(''); setFilterEndDate(''); setFilterVendor(''); }} className="px-2 text-red-700 hover:text-red-900 font-semibold">
                      Limpiar
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6 bg-white text-slate-950">
              {filteredHistory.length > 0 && (
                <div className="mb-8 p-4 border border-slate-200 rounded-xl bg-white text-slate-950 shadow-sm">
                  <h3 className="font-bold text-slate-950 mb-4 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-blue-700" />
                    Gráfica de Ventas y Cobros (Filtrados)
                  </h3>
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#CBD5E1" />
                        <XAxis dataKey="fecha" tick={{fill: '#0F172A', fontSize: 12}} />
                        <YAxis tick={{fill: '#0F172A', fontSize: 12}} tickFormatter={(value) => `Q${value}`} />
                        <RechartsTooltip
                          formatter={(value) => [`Q${value.toLocaleString('es-GT')}`, undefined]}
                          contentStyle={{borderRadius: '8px', border: '1px solid #cbd5e1', color: '#0f172a', backgroundColor: '#ffffff', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                        />
                        <Legend wrapperStyle={{paddingTop: '20px', color: '#0F172A'}} />
                        <Bar dataKey="Ventas" fill="#1D4ED8" radius={[4, 4, 0, 0]} barSize={30} />
                        <Bar dataKey="Cobros" fill="#047857" radius={[4, 4, 0, 0]} barSize={30} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
              {filteredHistory.length === 0 ? (
                <div className="p-8 text-center text-slate-800 font-medium">
                  <History className="w-12 h-12 mx-auto mb-3 text-slate-600" />
                  <p>No hay registros en el historial para los filtros seleccionados.</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {filteredHistory.map((entry, hIndex) => (
                    <div key={`hist-${entry.id}-${hIndex}`} className="p-6 hover:bg-slate-50 transition-colors text-slate-950">
                      <div className="flex justify-between items-center mb-4">
                        <div className="flex items-center gap-3">
                          <div className="bg-blue-100 p-2 rounded-lg text-blue-900">
                            <Calendar className="w-5 h-5" />
                          </div>
                          <div>
                            <h4 className="font-bold text-slate-950">Registro del {entry.date}</h4>
                            <p className="text-xs font-medium text-slate-800">Guardado el {new Date(entry.timestamp).toLocaleString('es-GT')}</p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleExportExcel(entry, `Supervision_${entry.date}`)}
                            className="bg-white text-slate-950 border-slate-400 font-semibold hover:bg-slate-100"
                          >
                            <Download className="w-4 h-4 mr-2" />
                            Exportar Excel
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDeleteRecord(entry.id)}
                            className="bg-red-600 hover:bg-red-700 text-white font-semibold"
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Eliminar
                          </Button>
                        </div>
                      </div>
                      
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left text-slate-950">
                          <thead className="bg-slate-200 text-slate-950 font-bold">
                            <tr>
                              <th className="px-3 py-2 rounded-tl-lg">Vendedor</th>
                              <th className="px-3 py-2 text-right">Ventas (Q)</th>
                              <th className="px-3 py-2 text-right">Cobros (Q)</th>
                              {(entry.puntos || DEFAULT_PUNTOS).map((p, pIndex) => (
                                <th key={`th2-${entry.id}-${p.id}-${pIndex}`} className="px-3 py-2 text-center">{p.label}</th>
                              ))}
                              <th className="px-3 py-2 text-center">Rep. Diario</th>
                              <th className="px-3 py-2 text-center">Publicación</th>
                              <th className="px-3 py-2 text-center">Devoluciones</th>
                              <th className="px-3 py-2 rounded-tr-lg">Observaciones</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 text-slate-950">
                            {Object.entries(entry.records || {})
                              .filter(([vend, data]) => {
                                if (filterVendor && !vend.toLowerCase().includes(filterVendor.toLowerCase())) return false;
                                return data.ventas || data.cobros || data.observaciones || data.puntoInicio || data.puntoMedio || data.puntoFin || data.reporteDiario || data.publicacion || data.devoluciones;
                              })
                              .map(([vendedor, data], vIndex) => (
                              <tr key={`tr2-${entry.id}-${vendedor}-${vIndex}`}>
                                <td className="px-3 py-2 font-bold text-slate-950">{vendedor}</td>
                                <td className="px-3 py-2 text-right font-semibold text-slate-950">Q{parseFloat(data.ventas || 0).toLocaleString('es-GT')}</td>
                                <td className="px-3 py-2 text-right font-medium text-slate-950">Q{parseFloat(data.cobros || 0).toLocaleString('es-GT')}</td>
                                {(entry.puntos || DEFAULT_PUNTOS).map((p, pIndex) => (
                                  <td key={`td2-${entry.id}-${vendedor}-${p.id}-${pIndex}`} className="px-3 py-2 text-center text-slate-900">
                                    {data[p.id] ? `✅ ${data[p.timeId] || ''}` : '❌'}
                                  </td>
                                ))}
                                <td className="px-3 py-2 text-center text-slate-900">{data.reporteDiario ? `✅ ${data.horaReporteDiario || ''}` : '❌'}</td>
                                <td className="px-3 py-2 text-center text-slate-900">{data.publicacion ? '✅' : '❌'}</td>
                                <td className="px-3 py-2 text-center text-slate-900">{data.devoluciones || '-'}</td>
                                <td className="px-3 py-2 text-slate-800 max-w-[200px] truncate" title={data.observaciones}>
                                  {data.observaciones || '-'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
          </motion.div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
