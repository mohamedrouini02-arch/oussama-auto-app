import { COMPANY, COMPANY_PHONES } from '@/lib/company'
import { Sale } from '@/lib/sales'
import { format } from 'date-fns'

const DOCUMENTS = [
    { field: 'passport_photo_url', label: 'Passport' },
    { field: 'id_card_url', label: 'ID front' },
    { field: 'id_card_back_url', label: 'ID back' },
] as const

const Line = ({ label, value }: { label: string; value: string | number | null }) => (
    <p>
        <span className="text-[#5b6167]">{label}: </span>
        <span className="font-medium">{value || '-'}</span>
    </p>
)

/** The list given to the shipping company: one row per car, with the client's papers. Links in `sales` must be signed. */
export default function ManifestTemplate({ shipment, sales }: { shipment: string; sales: Sale[] }) {
    return (
        <div dir="ltr" lang="en" className="paper paper-landscape w-[285mm] p-[8mm] text-[11px] leading-normal print:w-full print:p-0">
            <style>{'@page { size: A4 landscape; margin: 8mm; }'}</style>
            <header className="flex items-end justify-between border-b-4 border-[#ff5f0f] pb-3">
                <div className="flex items-end gap-5">
                    <img src="/invoice-logo.png" alt="OUSSAMA AUTO" className="h-12 w-auto" />
                    <div>
                        <h1 className="text-lg font-semibold">Export manifest {shipment}</h1>
                        <p className="text-[#5b6167]">Boulevard, El-Milia, Jijel. Tel. {COMPANY_PHONES}, {COMPANY.email}</p>
                    </div>
                </div>
                <p className="text-end">
                    {format(new Date(), 'dd/MM/yyyy')}
                    <br />
                    {sales.length} {sales.length === 1 ? 'vehicle' : 'vehicles'}
                </p>
            </header>
            <table className="w-full">
                <thead>
                    <tr className="border-b border-[#17191c] text-start">
                        <th className="w-8 py-2 text-start font-medium">No.</th>
                        <th className="w-[27%] py-2 text-start font-medium">Consignee</th>
                        <th className="w-[23%] py-2 text-start font-medium">Vehicle</th>
                        <th className="py-2 text-start font-medium">Identity documents</th>
                    </tr>
                </thead>
                <tbody>
                    {sales.map((sale, index) => (
                        <tr key={sale.id} className="break-inside-avoid border-b border-[#d9dcde] align-top">
                            <td className="py-3 font-semibold">{index + 1}</td>
                            <td contentEditable suppressContentEditableWarning className="py-3 pe-4">
                                <Line label="Name" value={sale.customer_name} />
                                <Line label="Address" value={sale.customer_address} />
                                <Line label="Tel" value={sale.customer_phone} />
                                <Line label="Passport" value={sale.passport_number} />
                                <Line label="NIN" value={sale.customer_id_card} />
                                <Line label="Postal code" value={sale.customer_postal_code} />
                                <Line label="Email" value={sale.customer_email} />
                            </td>
                            <td contentEditable suppressContentEditableWarning className="py-3 pe-4">
                                <p className="font-semibold uppercase">
                                    {[sale.car_brand, sale.car_model, sale.car_trim].filter(Boolean).join(' ')}
                                </p>
                                <p className="font-semibold tracking-wide uppercase">{sale.car_vin || 'VIN: -'}</p>
                                <Line label="Year" value={sale.car_year} />
                                <Line label="Colour" value={sale.car_color} />
                                <Line label="Mileage" value={sale.car_milage && `${sale.car_milage.toLocaleString('en-US')} km`} />
                                <Line label="Origin" value={sale.country_of_origin} />
                            </td>
                            <td className="py-3">
                                <div className="grid grid-cols-3 gap-2">
                                    {DOCUMENTS.map(({ field, label }) => (
                                        <div key={field}>
                                            <p className="mb-1 text-[#5b6167]">{label}</p>
                                            {sale[field] ? (
                                                <img src={sale[field]} alt={label} className="h-28 w-full border border-[#d9dcde] object-contain" />
                                            ) : (
                                                <p className="grid h-28 place-items-center border border-dashed border-[#d9dcde] text-[#5b6167]">Missing</p>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
            <footer className="mt-8 flex break-inside-avoid justify-between">
                <p>
                    <span className="font-medium">Shipper: OUSSAMA AUTO</span>
                    <br />
                    Certified complete and accurate for maritime transport.
                </p>
                <p className="h-20 w-64 border-b border-[#17191c]">Carrier or port inspector, signature and stamp</p>
            </footer>
        </div>
    )
}
