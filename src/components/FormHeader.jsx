import Logo from './Logo';

export default function FormHeader({ title, subtitle, logoSize = "medium" }) {
  return (
    <div className="mb-6 bg-white text-slate-950 p-4 sm:p-5 rounded-2xl border border-blue-900/20 shadow-sm print:border-none print:shadow-none print:p-0 print:mb-4">
      <div className="flex flex-col sm:flex-row items-center sm:items-start justify-between gap-4">
        <div className="text-center sm:text-left flex-1">
          <h2 className="text-base sm:text-lg font-black tracking-tight text-blue-950 leading-tight">
            DISTRIBUIDORA COMERCIAL EL OLAM S.A.
          </h2>
          <p className="text-xs sm:text-sm font-bold text-slate-900 mt-0.5">
            Droguería El Olam • Atención, Servicio y Calidad
          </p>
          <p className="text-[11px] sm:text-xs font-medium text-slate-800 mt-1">
            7a. Avenida "A" 17-67 Colonia Aurora I Zona 13, Guatemala
          </p>
          <p className="text-[11px] sm:text-xs font-medium text-slate-800">
            PBX: 2308-4353 • Teléfonos: 2332-7814, 2339-4613
          </p>
          {title && (
            <div className="mt-3 pt-2 border-t border-slate-200">
              <h3 className="text-sm sm:text-base font-black uppercase text-blue-950 tracking-wide">
                {title}
              </h3>
              {subtitle && <p className="text-xs font-medium text-slate-800">{subtitle}</p>}
            </div>
          )}
        </div>
        <div className="shrink-0 flex items-center justify-center sm:justify-end">
          <Logo size={logoSize} />
        </div>
      </div>
    </div>
  );
}

/**
 * Encabezado oficial unificado: tarjeta institucional + franja degradada azul marino vivo,
 * idéntico al estilo de Apertura de Código, Solicitud/Liquidación de Viáticos y Plantilla Boletas.
 */
export function OfficialFormHeader({ title, subtitle = null, logoSize = "small" }) {
  return (
    <>
      <FormHeader logoSize={logoSize} />
      {title && (
        <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-blue-950 text-white text-center py-2.5 px-4 rounded-xl mb-4 sm:mb-6 shadow-md print:bg-blue-900">
          <h2 className="text-base sm:text-lg font-black tracking-wide uppercase text-white">{title}</h2>
          {subtitle && (
            <p className="text-[11px] sm:text-xs font-semibold text-blue-100 mt-0.5">{subtitle}</p>
          )}
        </div>
      )}
    </>
  );
}
