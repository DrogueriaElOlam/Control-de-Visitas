import React, { useState, useEffect } from 'react';
import { Trash2, Save, X, Settings, Plus, Minus, Loader2, Edit, Check, Printer, AlertCircle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer } from 'recharts';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Checkbox } from './ui/checkbox';
import { supabase } from '../lib/supabase';
import { getLocalDateString } from '../lib/dateUtils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "./ui/dialog";
import { Label } from "./ui/label";
import { OfficialFormHeader } from './FormHeader';

const isE2bSandbox = window.location.hostname.includes('e2b.app') || window.location.hostname.includes('e2b.dev') || window.self !== window.top;

export default function VendorEvaluationForm({ 
  onSave, 
  onCancel, 
  initialData = null 
}) {
  const [loadingSettings, setLoadingSettings] = useState(true);
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [settingsId, setSettingsId] = useState(null);

  // Template State (for Admin Mode)
  const [templateAspects, setTemplateAspects] = useState([]);
  const [sellerRoutes, setSellerRoutes] = useState({});
  const [tableHeaders, setTableHeaders] = useState([
    "Aspecto a Evaluar", 
    "Descripción del Indicador", 
    "Checklist", 
    "Porcentaje de Evaluación", 
    "Porcentaje Recibido", 
    "Grand Total"
  ]);

  // Form State (for Evaluation Mode)
  const [formData, setFormData] = useState({
    fecha: getLocalDateString(),
    vendedor: '',
    ruta: '',
    observaciones: '',
    aspectos: []
  });

  const [availableRoutes, setAvailableRoutes] = useState([]);
  const [editMode, setEditMode] = useState(false);

  const [showSandboxWarning, setShowSandboxWarning] = useState(false);

  const handleExportPDF = () => {
    if (isE2bSandbox) {
      setShowSandboxWarning(true);
      return;
    }
    window.print();
  };


  // Fetch Settings on Mount
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        setLoadingSettings(true);
        const { data, error } = await supabase
          .from('vendor_evaluation_settings')
          .select('*')
          .single();

        if (error) {
            console.error("Error fetching settings:", error);
            // Fallback if table is empty or error (though we seeded it)
            return;
        }

        if (data) {
          setSettingsId(data.id);
          setTemplateAspects(data.aspects_template);
          setSellerRoutes(data.vendor_routes);
          if (data.table_headers) setTableHeaders(data.table_headers);

          // Initialize form data aspects if not in edit mode (or even if in edit mode, we might need structure)
          if (!initialData) {
            setFormData(prev => ({ ...prev, aspectos: JSON.parse(JSON.stringify(data.aspects_template)) }));
          }
        }
      } finally {
        setLoadingSettings(false);
      }
    };

    fetchSettings();
  }, [initialData]);

  // Handle Initial Data for Editing an Evaluation
  useEffect(() => {
    if (initialData && !loadingSettings && templateAspects.length > 0) {
      setEditMode(true);
      
      let loadedAspects = JSON.parse(JSON.stringify(templateAspects));
      
      if (initialData.aspectos) {
        loadedAspects = loadedAspects.map(newAsp => {
            const oldAsp = initialData.aspectos.find(a => 
                (a.id === newAsp.id) || 
                (a.description === newAsp.description) ||
                (a.indicador === newAsp.indicador)
            );
            return oldAsp ? { ...newAsp, checklist: oldAsp.checklist } : newAsp;
        });
      }

      setFormData({
        ...initialData,
        aspectos: loadedAspects
      });
    }
  }, [initialData, loadingSettings, templateAspects]);

  // Update Available Routes when Vendor Changes
  useEffect(() => {
    if (formData.vendedor && sellerRoutes[formData.vendedor]) {
      setAvailableRoutes(sellerRoutes[formData.vendedor]);
    } else {
      setAvailableRoutes([]);
    }
  }, [formData.vendedor, sellerRoutes]);

  // Handle Checkbox (Evaluation Mode)
  const handleCheckboxChange = (id, checked) => {
    setFormData(prev => ({
      ...prev,
      aspectos: prev.aspectos.map(asp => 
        asp.id === id ? { ...asp, checklist: checked } : asp
      )
    }));
  };

  // --------------------------------------------------------------------------
  // ADMIN MODE HANDLERS
  // --------------------------------------------------------------------------

  const handleAdminHeaderChange = (index, value) => {
    const newHeaders = [...tableHeaders];
    newHeaders[index] = value;
    setTableHeaders(newHeaders);
  };

  const handleAdminAspectChange = (index, field, value) => {
    const newAspects = [...templateAspects];
    newAspects[index] = { ...newAspects[index], [field]: value };
    // Auto-update ID if needed? No, ID should be stable or generic.
    // If weight changes, we might want to ensure numbers.
    if (field === 'weight') {
        newAspects[index][field] = parseFloat(value) || 0;
    }
    setTemplateAspects(newAspects);
  };

  const handleAddRow = () => {
    const newRow = {
      id: `new_${Date.now()}`,
      category: "NUEVA CATEGORÍA",
      description: "Nueva descripción",
      indicador: "Nuevo Indicador",
      weight: 0,
      checklist: false
    };
    setTemplateAspects([...templateAspects, newRow]);
  };

  const handleDeleteRow = (index) => {
    const newAspects = [...templateAspects];
    newAspects.splice(index, 1);
    setTemplateAspects(newAspects);
  };

  const saveAdminChanges = async () => {
    if (!settingsId) return;
    
    try {
      const { error } = await supabase
        .from('vendor_evaluation_settings')
        .update({
          aspects_template: templateAspects,
          vendor_routes: sellerRoutes,
          table_headers: tableHeaders,
          updated_at: new Date().toISOString()
        })
        .eq('id', settingsId);

      if (error) throw error;
      
      alert("Cambios administrativos guardados correctamente.");
      // Also update the current form data structure to reflect changes immediately
      setFormData(prev => ({
        ...prev,
        aspectos: JSON.parse(JSON.stringify(templateAspects))
      }));
      setIsAdminMode(false);
    } catch (err) {
      console.error("Error saving settings:", err);
      alert("Error al guardar los cambios.");
    }
  };

  const discardAdminChanges = async () => {
    setLoadingSettings(true);
    // Refetch
    const { data } = await supabase
      .from('vendor_evaluation_settings')
      .select('*')
      .single();
      
    if (data) {
      setTemplateAspects(data.aspects_template);
      setSellerRoutes(data.vendor_routes);
      if (data.table_headers) setTableHeaders(data.table_headers);
    }
    setLoadingSettings(false);
    setIsAdminMode(false);
  };

  // Vendor Management Handlers
  const handleAddVendor = (name) => {
    if (name && !sellerRoutes[name]) {
        setSellerRoutes({ ...sellerRoutes, [name]: [] });
    }
  };

  const handleDeleteVendor = (name) => {
    const newRoutes = { ...sellerRoutes };
    delete newRoutes[name];
    setSellerRoutes(newRoutes);
  };

  const handleAddRoute = (vendor, route) => {
    if (vendor && route) {
        setSellerRoutes({
            ...sellerRoutes,
            [vendor]: [...(sellerRoutes[vendor] || []), route]
        });
    }
  };

  const handleDeleteRoute = (vendor, routeIndex) => {
    const newRoutes = [...sellerRoutes[vendor]];
    newRoutes.splice(routeIndex, 1);
    setSellerRoutes({ ...sellerRoutes, [vendor]: newRoutes });
  };


  // --------------------------------------------------------------------------
  // RENDER HELPERS
  // --------------------------------------------------------------------------

  // Grouping Logic
  // Use templateAspects in Admin Mode, formData.aspectos in Evaluation Mode
  const activeAspects = isAdminMode ? templateAspects : formData.aspectos;

  const groupedAspects = activeAspects.reduce((acc, asp) => {
    if (!acc[asp.category]) {
      acc[asp.category] = { items: [], totalWeight: 0, receivedScore: 0 };
    }
    acc[asp.category].items.push(asp);
    acc[asp.category].totalWeight += (parseFloat(asp.weight) || 0);
    if (asp.checklist) {
      acc[asp.category].receivedScore += (parseFloat(asp.weight) || 0);
    }
    return acc;
  }, {});

  const categories = Object.keys(groupedAspects);
  const totalScore = categories.reduce((sum, cat) => sum + groupedAspects[cat].receivedScore, 0);

  const averageScore = Math.round(totalScore);
  const needsImprovement = averageScore < 80;
  const aspectsToImprove = activeAspects.filter(asp => !asp.checklist);
  
  const chartData = categories.map(cat => ({
    name: cat,
    "Puntaje Obtenido": Number(groupedAspects[cat].receivedScore.toFixed(2)),
    "Puntaje Máximo": Number(groupedAspects[cat].totalWeight.toFixed(2))
  }));


  const handleSubmit = () => {
    if (!formData.vendedor || !formData.fecha || !formData.ruta) {
      alert('Por favor complete la fecha, el vendedor y la ruta.');
      return;
    }
    
    const enrichedAspects = formData.aspectos.map(asp => ({
        ...asp,
        aspecto: asp.category,
        porcentaje: asp.weight,
        porcentajeRecibido: asp.checklist ? asp.weight : 0
    }));

    onSave({ 
      ...formData,
      aspectos: enrichedAspects,
      total: totalScore,
    });
  };

  const headerBg = "bg-gradient-to-r from-blue-900 to-blue-950 text-white";
  const borderColor = "border-blue-900/20";

  if (loadingSettings) {
    return <div className="p-8 flex justify-center"><Loader2 className="animate-spin h-8 w-8 text-blue-700" /></div>;
  }

  return (
    <div className="bg-white text-slate-950 p-4 sm:p-6 md:p-8 max-w-[1400px] mx-auto rounded-2xl border border-blue-900/20 shadow-sm font-sans text-xs relative">
      
      {/* Admin Mode Toggle */}
      <div className="flex justify-end mb-3 print:hidden">
         {!isAdminMode ? (
             <Button size="sm" onClick={() => setIsAdminMode(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-sm cursor-pointer">
                 <Settings className="w-4 h-4 mr-2" /> Modo Administrador
             </Button>
         ) : (
             <div className="flex gap-2">
                 <Button variant="destructive" size="sm" onClick={discardAdminChanges} className="bg-red-600 hover:bg-red-700 text-white font-bold cursor-pointer">
                     <X className="w-4 h-4 mr-2" /> Descartar Cambios
                 </Button>
                 <Button size="sm" onClick={saveAdminChanges} className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer">
                     <Save className="w-4 h-4 mr-2" /> Guardar Cambios Administrativos
                 </Button>
             </div>
         )}
      </div>

      <OfficialFormHeader title="EVALUACIÓN DE DESEMPEÑO DE VENDEDORES RUTERO" />

      {/* Header Fields */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 p-4 rounded-xl border border-blue-900/20 bg-blue-50/50 items-end text-slate-950">
        <div>
           <label className="block font-bold text-blue-950 mb-1.5">Fecha Evaluación:</label>
           <Input 
              type="date" 
              value={formData.fecha}
              onChange={(e) => setFormData({...formData, fecha: e.target.value})}
              className="w-full border-blue-900/30 bg-white text-slate-950 font-semibold rounded-lg h-9 text-xs focus:border-blue-600"
              disabled={isAdminMode}
            />
        </div>
        <div>
            <label className="block font-bold text-blue-950 mb-1.5">Vendedor:</label>
            <Select 
              value={formData.vendedor} 
              onValueChange={(val) => setFormData({...formData, vendedor: val, ruta: ''})}
              disabled={isAdminMode}
            >
              <SelectTrigger className="w-full border-blue-900/30 bg-white text-slate-950 font-semibold rounded-lg h-9 text-xs focus:border-blue-600">
                <SelectValue placeholder="Seleccionar Vendedor" />
              </SelectTrigger>
              <SelectContent className="bg-white text-slate-950 border border-slate-300 shadow-lg z-[9999]">
                {Object.keys(sellerRoutes).sort().map((v, i) => (
                  <SelectItem key={i} value={v} className="text-slate-950 font-medium focus:bg-blue-100 focus:text-blue-950 cursor-pointer">{v}</SelectItem>
                ))}
              </SelectContent>
            </Select>
        </div>
        <div>
            <label className="block font-bold text-blue-950 mb-1.5">Ruta:</label>
            <Select 
              value={formData.ruta} 
              onValueChange={(val) => setFormData({...formData, ruta: val})}
              disabled={!formData.vendedor || isAdminMode}
            >
              <SelectTrigger className="w-full border-blue-900/30 bg-white text-slate-950 font-semibold rounded-lg h-9 text-xs focus:border-blue-600">
                <SelectValue placeholder="Seleccionar Ruta" />
              </SelectTrigger>
              <SelectContent className="bg-white text-slate-950 border border-slate-300 shadow-lg z-[9999]">
                {availableRoutes.map((r, i) => (
                  <SelectItem key={i} value={r} className="text-slate-950 font-medium focus:bg-blue-100 focus:text-blue-950 cursor-pointer">{r}</SelectItem>
                ))}
              </SelectContent>
            </Select>
        </div>
      </div>

      {/* Admin: Vendor Management */}
      {isAdminMode && (
          <div className="mb-8 p-5 rounded-xl border-2 border-dashed border-blue-400 bg-blue-50/40">
              <h3 className="font-black text-base text-blue-950 mb-4 bg-blue-100/80 border-l-4 border-blue-900 px-3 py-1.5 rounded-r uppercase">Gestión de Vendedores y Rutas</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div>
                      <h4 className="font-bold mb-2">Vendedores</h4>
                      <div className="flex gap-2 mb-2">
                          <Input id="new-vendor" placeholder="Nuevo Vendedor" className="h-8" />
                          <Button size="sm" onClick={() => {
                              const el = document.getElementById('new-vendor');
                              handleAddVendor(el.value);
                              el.value = '';
                          }}><Plus className="w-4 h-4" /></Button>
                      </div>
                      <div className="max-h-60 overflow-y-auto border border-gray-300 p-2">
                          {Object.keys(sellerRoutes).sort().map(vendor => (
                              <div key={vendor} className="flex justify-between items-center py-1 border-b last:border-0">
                                  <span>{vendor}</span>
                                  <Button variant="ghost" size="icon" className="h-6 w-6 text-red-500" onClick={() => handleDeleteVendor(vendor)}>
                                      <Trash2 className="w-3 h-3" />
                                  </Button>
                              </div>
                          ))}
                      </div>
                  </div>
                  <div>
                      <h4 className="font-bold mb-2">Rutas para: {formData.vendedor || "(Seleccione un vendedor arriba)"}</h4>
                      {formData.vendedor ? (
                          <>
                            <div className="flex gap-2 mb-2">
                                <Input id="new-route" placeholder="Nueva Ruta" className="h-8" />
                                <Button size="sm" onClick={() => {
                                    const el = document.getElementById('new-route');
                                    handleAddRoute(formData.vendedor, el.value);
                                    el.value = '';
                                }}><Plus className="w-4 h-4" /></Button>
                            </div>
                            <div className="max-h-60 overflow-y-auto border border-gray-300 p-2">
                                {sellerRoutes[formData.vendedor]?.map((route, idx) => (
                                    <div key={idx} className="flex justify-between items-center py-1 border-b last:border-0">
                                        <span>{route}</span>
                                        <Button variant="ghost" size="icon" className="h-6 w-6 text-red-500" onClick={() => handleDeleteRoute(formData.vendedor, idx)}>
                                            <Trash2 className="w-3 h-3" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                          </>
                      ) : (
                          <p className="text-slate-700 italic font-medium">Seleccione un vendedor en el desplegable principal para editar sus rutas.</p>
                      )}
                  </div>
              </div>
          </div>
      )}

      {/* Main Table */}
      <div className="mb-6 overflow-x-auto rounded-xl border border-blue-900/20 shadow-xs text-slate-950">
        <table className={`w-full border-collapse border ${borderColor} text-xs text-slate-950`}>
          <thead>
            <tr className={`${headerBg} text-center font-bold text-white`}>
              {tableHeaders.map((header, idx) => (
                  <th key={idx} className={`border border-blue-800 p-2 text-white ${idx === 2 ? 'w-12' : idx >= 3 ? 'w-16' : ''}`}>
                      {isAdminMode ? (
                          <Input 
                            value={header} 
                            onChange={(e) => handleAdminHeaderChange(idx, e.target.value)} 
                            className="h-6 text-xs text-center font-bold bg-white text-slate-950 border-none p-0 focus:ring-0" 
                          />
                      ) : header}
                  </th>
              ))}
              {isAdminMode && <th className="border border-blue-800 p-2 w-8 text-white">Acciones</th>}
            </tr>
          </thead>
          <tbody>
            {categories.map((category, catIdx) => {
              const { items, receivedScore } = groupedAspects[category];
              return items.map((item, itemIdx) => {
                // Find global index for editing
                const globalIndex = activeAspects.findIndex(a => a === item);
                
                return (
                <tr key={item.id || globalIndex} className="hover:bg-blue-50/50 text-slate-950">
                  
                  {/* Category Column (1) */}
                  {itemIdx === 0 && (
                    <td className={`border ${borderColor} p-2.5 font-black align-middle bg-blue-50 text-blue-950`} rowSpan={items.length}>
                      {isAdminMode ? (
                          <Input 
                             value={item.category} 
                             onChange={(e) => handleAdminAspectChange(globalIndex, 'category', e.target.value)}
                             className="h-full w-full text-xs font-bold bg-white text-slate-950 border-gray-300"
                          />
                      ) : category}
                    </td>
                  )}

                  {/* Indicator & Description (2) */}
                  <td className={`border ${borderColor} p-2 text-slate-950`}>
                    {isAdminMode ? (
                        <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-1">
                                <span className="font-semibold text-blue-950 w-16">Indicador:</span>
                                <Input 
                                    value={item.indicador} 
                                    onChange={(e) => handleAdminAspectChange(globalIndex, 'indicador', e.target.value)}
                                    className="h-6 text-xs flex-1 bg-white text-slate-950"
                                />
                            </div>
                            <div className="flex items-center gap-1">
                                <span className="text-slate-800 font-medium w-16">Desc:</span>
                                <Input 
                                    value={item.description} 
                                    onChange={(e) => handleAdminAspectChange(globalIndex, 'description', e.target.value)}
                                    className="h-6 text-xs flex-1 bg-white text-slate-950"
                                />
                            </div>
                        </div>
                    ) : (
                        <><span className="font-bold text-blue-900">{item.indicador}:</span> <span className="text-slate-900">{item.description}</span></>
                    )}
                  </td>

                  {/* Checklist (3) */}
                  <td className={`border ${borderColor} p-1 text-center align-middle`}>
                    {!isAdminMode && (
                        <Checkbox 
                        checked={item.checklist} 
                        onCheckedChange={(checked) => handleCheckboxChange(item.id, checked)}
                        className="h-5 w-5 border-blue-800 bg-white data-[state=checked]:bg-blue-700 data-[state=checked]:text-white mx-auto"
                        />
                    )}
                    {isAdminMode && <span className="text-slate-700">-</span>}
                  </td>

                  {/* Porcentaje de Evaluación (Item Weight) (4) */}
                  <td className={`border ${borderColor} p-1 text-center align-middle font-semibold text-slate-950`}>
                    {isAdminMode ? (
                        <Input 
                            type="number"
                            value={item.weight}
                            onChange={(e) => handleAdminAspectChange(globalIndex, 'weight', e.target.value)}
                            className="h-6 text-xs text-center w-full bg-white text-slate-950"
                        />
                    ) : `${item.weight}%`}
                  </td>

                  {/* Porcentaje Recibido (Category Total) (5) */}
                  {itemIdx === 0 && (
                     <td className={`border ${borderColor} p-1 text-center font-black align-middle bg-blue-50 text-blue-950`} rowSpan={items.length}>
                       {Math.round(receivedScore)}%
                     </td>
                  )}

                  {/* Grand Total (6) */}
                  {catIdx === 0 && itemIdx === 0 && (
                    <td className="border border-amber-400 p-2 text-center align-middle font-black text-xl bg-amber-100 text-blue-950" rowSpan={activeAspects.length}>
                      {Math.round(totalScore)}%
                    </td>
                  )}

                  {/* Admin Actions */}
                  {isAdminMode && (
                      <td className={`border ${borderColor} p-1 text-center align-middle`}>
                          <Button variant="ghost" size="icon" className="h-6 w-6 text-red-600" onClick={() => handleDeleteRow(globalIndex)}>
                              <Trash2 className="w-3 h-3" />
                          </Button>
                      </td>
                  )}
                </tr>
              )});
            })}
          </tbody>
        </table>
        {isAdminMode && (
            <div className="p-2 bg-blue-50/40">
                <Button variant="outline" size="sm" onClick={handleAddRow} className="w-full border-dashed border-blue-700 bg-white text-blue-950 font-bold hover:bg-blue-50">
                    <Plus className="w-4 h-4 mr-2" /> Agregar Nueva Fila
                </Button>
            </div>
        )}
      </div>

      
      {/* Resultados de Evaluación */}
      {!isAdminMode && (
      <div className="mb-6 grid grid-cols-1 md:grid-cols-2 gap-6 break-inside-avoid text-slate-950">
        <div className="border border-blue-900/20 rounded-xl p-4 sm:p-5 bg-blue-50/30 text-slate-950 shadow-xs">
          <h3 className="font-black text-sm sm:text-base bg-blue-50/90 border-l-4 border-blue-900 px-3 py-1.5 rounded-r mb-4 uppercase text-blue-950">Resultado de Evaluación</h3>
          <div className="mb-4">
            <span className="font-bold text-slate-900">Promedio General: </span>
            <span className={`text-2xl font-black ${averageScore >= 80 ? 'text-emerald-700' : 'text-red-600'}`}>
              {averageScore}%
            </span>
          </div>
          
          <div className="mb-4">
            <span className="font-bold text-slate-900">Estado: </span>
            <span className={`font-black ${needsImprovement ? 'text-red-600' : 'text-emerald-700'}`}>
              {needsImprovement ? 'Requiere Mejoras' : 'Desempeño Aceptable/Sobresaliente'}
            </span>
          </div>

          {aspectsToImprove.length > 0 && (
            <div>
              <span className="font-bold text-red-600 flex items-center gap-2 mb-2">
                <AlertCircle className="w-4 h-4" /> Aspectos a Mejorar:
              </span>
              <ul className="list-disc pl-5 text-xs text-slate-900 space-y-1">
                {aspectsToImprove.map((asp, idx) => (
                  <li key={idx}>
                    <span className="font-bold">{asp.category}:</span> {asp.indicador} - {asp.description}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {aspectsToImprove.length === 0 && (
             <p className="text-emerald-700 text-sm font-black mt-4">¡Excelente! Se cumplieron todos los aspectos evaluados.</p>
          )}
        </div>

        <div className="border border-blue-900/20 rounded-xl p-4 sm:p-5 h-72 bg-white text-slate-950 shadow-xs flex flex-col">
          <h3 className="font-black text-sm sm:text-base bg-blue-50/90 border-l-4 border-blue-900 px-3 py-1.5 rounded-r mb-3 uppercase text-blue-950">Análisis Gráfico</h3>
          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{fontSize: 10, fill: '#0f172a'}} interval={0} angle={-15} textAnchor="end" />
                <YAxis tick={{fontSize: 10, fill: '#0f172a'}} />
                <RechartsTooltip />
                <Legend wrapperStyle={{ fontSize: '10px', color: '#0f172a' }} />
                <Bar dataKey="Puntaje Obtenido" fill="#2563eb" radius={[4, 4, 0, 0]} name="Obtenido" />
                <Bar dataKey="Puntaje Máximo" fill="#10b981" radius={[4, 4, 0, 0]} name="Máximo" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      )}

      {/* Observations */}
      <div className="mb-6 text-slate-950">
        <label className="block font-black mb-2 bg-blue-50/90 border-l-4 border-blue-900 px-3 py-1.5 rounded-r text-blue-950 uppercase">Observaciones / Hallazgos</label>
        <Textarea 
          value={formData.observaciones}
          onChange={(e) => setFormData({...formData, observaciones: e.target.value})}
          className="w-full h-24 border border-blue-900/30 bg-white text-slate-950 font-medium placeholder:text-slate-500 rounded-xl resize-none p-3 text-sm focus:border-blue-600"
          placeholder="..."
          disabled={isAdminMode}
        />
      </div>

      {/* Rating Table - Static for now, could be dynamic if needed */}
      <div className="mb-6 text-slate-950">
        <h3 className="font-black mb-3 uppercase text-center bg-gradient-to-r from-blue-900 via-indigo-900 to-blue-950 text-white py-2 px-4 rounded-xl shadow-xs">Niveles de Evaluación del Vendedor</h3>
        <div className="overflow-x-auto rounded-xl border border-blue-900/20 shadow-xs">
          <table className={`w-full text-xs border-collapse border ${borderColor} text-slate-950`}>
            <thead>
              <tr className={`${headerBg} text-white`}>
                <th className="border border-blue-800 px-2 py-2 text-center w-32 text-white font-bold">Rango %</th>
                <th className="border border-blue-800 px-2 py-2 text-center w-1/3 text-white font-bold">Calificacion</th>
                <th className="border border-blue-800 px-2 py-2 text-center text-white font-bold">Perfil del Vendedor</th>
              </tr>
            </thead>
            <tbody>
              <tr className={Math.round(totalScore) >= 95 ? "bg-emerald-100" : ""}>
                <td className={`border ${borderColor} px-2 py-1.5 font-bold text-center text-emerald-800`}>95% - 100%</td>
                <td className={`border ${borderColor} px-2 py-1.5 font-bold text-center`}>Excelente / Top Performer</td>
                <td className={`border ${borderColor} px-2 py-1.5 text-center`}>Supera expectativas, modelo a seguir.</td>
              </tr>
              <tr className={Math.round(totalScore) >= 80 && Math.round(totalScore) <= 94 ? "bg-blue-100" : ""}>
                <td className={`border ${borderColor} px-2 py-1.5 font-bold text-center text-blue-800`}>80% - 94%</td>
                <td className={`border ${borderColor} px-2 py-1.5 font-bold text-center`}>Bueno / Competente</td>
                <td className={`border ${borderColor} px-2 py-1.5 text-center`}>Cumple con los estándares requeridos.</td>
              </tr>
              <tr className={Math.round(totalScore) >= 60 && Math.round(totalScore) <= 79 ? "bg-amber-100" : ""}>
                <td className={`border ${borderColor} px-2 py-1.5 font-bold text-center text-amber-800`}>60% - 79%</td>
                <td className={`border ${borderColor} px-2 py-1.5 font-bold text-center`}>Regular / En Observación</td>
                <td className={`border ${borderColor} px-2 py-1.5 text-center`}>Necesita mejorar en áreas específicas.</td>
              </tr>
              <tr className={Math.round(totalScore) < 60 ? "bg-red-100" : ""}>
                <td className={`border ${borderColor} px-2 py-1.5 font-bold text-center text-red-700`}>Menos del 60%</td>
                <td className={`border ${borderColor} px-2 py-1.5 font-bold text-center`}>Mediocre / Deficiente</td>
                <td className={`border ${borderColor} px-2 py-1.5 text-center`}>No cumple con los requisitos mínimos.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      
      <div className="flex flex-wrap justify-end gap-3 print:hidden pt-2 border-t border-blue-900/15">
        <Button onClick={handleExportPDF} className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg shadow-sm cursor-pointer">
          <Printer className="w-4 h-4 mr-2" /> Exportar a PDF
        </Button>
        <Button onClick={onCancel} className="bg-slate-600 hover:bg-slate-700 text-white font-bold rounded-lg shadow-sm cursor-pointer">
          <X className="w-4 h-4 mr-2" /> Cancelar
        </Button>
        <Button onClick={handleSubmit} className="bg-yellow-400 hover:bg-yellow-500 text-black font-black rounded-lg shadow-sm cursor-pointer" disabled={isAdminMode}>
          <Save className="w-4 h-4 mr-2" /> {editMode ? 'Actualizar Evaluación' : 'Guardar Evaluación'}
        </Button>
      </div>

      <Dialog open={showSandboxWarning} onOpenChange={setShowSandboxWarning}>
        <DialogContent className="bg-white text-slate-950 border border-slate-300">
          <DialogHeader>
            <DialogTitle className="text-slate-950">Funcionalidad no disponible</DialogTitle>
          </DialogHeader>
          <div className="p-4 bg-yellow-50 text-yellow-950 font-medium rounded-md border border-yellow-300">
            Estás en un entorno de desarrollo. Esta funcionalidad de exportación a PDF (impresión) requiere que publiques la aplicación a producción para funcionar correctamente.
          </div>
          <DialogFooter>
            <Button onClick={() => setShowSandboxWarning(false)} className="bg-blue-700 text-white">Entendido</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
}
