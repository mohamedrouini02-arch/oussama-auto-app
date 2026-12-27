import { COMPANY, COMPANY_PHONES } from '@/lib/company'
import { PaperData } from '@/lib/paper'
import { clsx } from 'clsx'
import { Check } from 'lucide-react'
import { ReactNode } from 'react'

const money = (amount: number) => `${amount.toLocaleString('fr-FR').replace(/\s/g, ' ')} DA`

/** Text that can be corrected on screen before printing. */
const Editable = ({ children, className }: { children: ReactNode; className?: string }) => (
    <span contentEditable suppressContentEditableWarning className={className}>
        {children}
    </span>
)

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
    <tr className="border-b border-[#d9dcde]">
        <th className="w-[42%] py-1.5 pe-3 text-start font-normal text-[#5b6167]">{label}</th>
        <td className="py-1.5 font-medium">
            <Editable>{children}</Editable>
        </td>
    </tr>
)

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
    <section>
        <h2 className="mb-1 border-b-2 border-[#17191c] pb-1.5 text-sm font-semibold">{title}</h2>
        {children}
    </section>
)

const Choice = ({ checked, children }: { checked: boolean; children: ReactNode }) => (
    <span className="inline-flex items-center gap-1.5">
        <span className="grid h-3.5 w-3.5 place-items-center border border-[#17191c]">{checked && <Check className="h-3 w-3" strokeWidth={3} />}</span>
        {children}
    </span>
)

/** The order form handed to the client, one A4 page in French. */
export default function InvoiceTemplate({ data }: { data: PaperData }) {
    const left = Math.max(0, data.total - data.paid)
    const method = data.paymentMethod.toLowerCase()
    const isCash = /esp[eè]ce|cash/.test(method)
    const isBank = /carte|cb|card|virement|bank|transfer/.test(method)

    return (
        <div dir="ltr" lang="fr">
            <style>{'@page { size: A4 portrait; margin: 0; }'}</style>
            <div className="paper paper-a4 text-[12px] leading-normal">
                <header className="flex items-start justify-between gap-6">
                    <img src="/invoice-logo.png" alt="OUSSAMA AUTO" className="h-14 w-auto" />
                    <div className="text-end text-[11px] text-[#5b6167]">
                        <p className="font-medium text-[#17191c]">Importation de véhicules de moins de 3 ans</p>
                        <p>Boulevard, El-Milia, Jijel</p>
                        <p>{COMPANY_PHONES}</p>
                        <p>{COMPANY.email}</p>
                    </div>
                </header>

                <div className="mt-8 flex items-end justify-between border-b-4 border-[#ff5f0f] pb-3">
                    <h1 className="text-2xl font-semibold">Bon de commande</h1>
                    <p className="text-end">
                        N° <Editable className="text-lg font-semibold">{data.orderNumber}</Editable>
                        <br />
                        Date : <Editable>{data.date}</Editable>
                    </p>
                </div>

                <div className="mt-6 space-y-6">
                    <Section title="Client">
                        <table className="w-full">
                            <tbody>
                                <Row label="Nom">{data.name}</Row>
                                <Row label="N° d'identité">{data.id}</Row>
                                <Row label="Adresse">{data.address}</Row>
                                <Row label="Téléphone">{data.phone}</Row>
                            </tbody>
                        </table>
                    </Section>

                    <div className="grid grid-cols-2 items-start gap-8">
                        <Section title="Véhicule">
                            <table className="w-full">
                                <tbody>
                                    <Row label="Marque">{data.brand}</Row>
                                    <Row label="Modèle">{data.model}</Row>
                                    <Row label="Finition">{data.trim}</Row>
                                    <Row label="Couleur">{data.color}</Row>
                                    <Row label="Énergie">{data.energy}</Row>
                                    <Row label="Transmission">{data.transmission}</Row>
                                    <Row label="Année">{data.year}</Row>
                                    <Row label="Kilométrage">{data.mileage}</Row>
                                    <Row label="N° VIN">{data.vin}</Row>
                                    <Row label="Pays d'export">{data.origin}</Row>
                                </tbody>
                            </table>
                        </Section>
                        <Section title="Paiement">
                            <table className="w-full">
                                <tbody>
                                    <Row label="Montant total">{money(data.total)}</Row>
                                    <Row label="Montant payé">{money(data.paid)}</Row>
                                </tbody>
                            </table>
                            <p className={clsx('mt-3 flex items-center justify-between px-3 py-2.5', left > 0 ? 'bg-[#17191c] text-white' : 'bg-[#f1f2f2]')}>
                                Reste à payer
                                <Editable className="text-base font-semibold">{money(left)}</Editable>
                            </p>
                            <p className="mt-4 flex gap-5">
                                <Choice checked={isCash}>Espèces</Choice>
                                <Choice checked={isBank}>Carte ou virement</Choice>
                            </p>
                            <p className="mt-3">
                                Livraison : <Editable className="font-medium">{data.delivery}</Editable>
                            </p>
                            <p className="mt-4 mb-1 text-[#5b6167]">Note</p>
                            <div contentEditable suppressContentEditableWarning className="min-h-16 border border-[#d9dcde] p-2">
                                Véhicule conforme aux spécifications convenues. Délais d&apos;expédition estimés communiqués au client.
                            </div>
                        </Section>
                    </div>

                    <div className="space-y-1.5">
                        <p contentEditable suppressContentEditableWarning>
                            Le montant de <strong>{money(data.paid)}</strong> a été reçu du client <strong>{data.name}</strong> dans le cadre du processus
                            d&apos;importation d&apos;une voiture{' '}
                            <strong>
                                {data.brand} {data.model}
                            </strong>
                            . Le montant restant dû, <strong>{money(left)}</strong>, est à payer ultérieurement, après l&apos;expédition.
                        </p>
                        <p contentEditable suppressContentEditableWarning className="font-medium">
                            NB : le client est tenu de respecter les délais de paiement. En cas de retard, il assumera les frais conformément au contrat conclu
                            entre les deux parties.
                        </p>
                    </div>
                </div>

                <footer className="mt-auto pt-6">
                    <p className="mb-5">
                        Fait à <Editable className="font-medium">El-Milia</Editable>, le <Editable className="font-medium">{data.date}</Editable>
                    </p>
                    <div className="grid grid-cols-2 gap-16">
                        {['Signature du client', 'Signature du vendeur'].map(label => (
                            <p key={label} className="h-24 border-b border-[#17191c] font-medium">
                                {label}
                            </p>
                        ))}
                    </div>
                </footer>
            </div>
        </div>
    )
}
