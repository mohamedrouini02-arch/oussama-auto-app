/** Brands and models offered while typing. Anything else can still be typed. */
export const CAR_MODELS: Record<string, string[]> = {
    Renault: ['Arkana', 'QM6', 'SM6', 'XM3'],
    Kia: ['Morning', 'Ray', 'Seltos', 'Sportage', 'K3', 'K5', 'K8', 'Sorento', 'Carnival', 'Niro', 'Stonic', 'EV6'],
    Hyundai: ['Casper', 'Venue', 'Kona', 'Avante', 'Accent', 'Tucson', 'Santa Fe', 'Sonata', 'Grandeur', 'Palisade', 'Staria', 'Ioniq 5'],
    Chevrolet: ['Spark', 'Trax', 'Trailblazer', 'Malibu', 'Equinox'],
    Genesis: ['G70', 'G80', 'GV70', 'GV80'],
    KGM: ['Tivoli', 'Korando', 'Torres', 'Rexton'],
}

export const modelsOf = (brand: string | null | undefined) => {
    const key = Object.keys(CAR_MODELS).find(name => name.toLowerCase() === brand?.trim().toLowerCase())
    return key ? CAR_MODELS[key] : Object.values(CAR_MODELS).flat()
}

// The French words are stored because they are printed on the order form.
export const ENERGIES = ['Essence', 'Diesel', 'Hybride', 'Électrique', 'GPL'] as const
export const GEARBOXES = ['Automatique', 'Manuelle'] as const

export const WILAYAS = [
    'Adrar', 'Chlef', 'Laghouat', 'Oum El Bouaghi', 'Batna', 'Béjaïa', 'Biskra', 'Béchar', 'Blida', 'Bouira',
    'Tamanrasset', 'Tébessa', 'Tlemcen', 'Tiaret', 'Tizi Ouzou', 'Alger', 'Djelfa', 'Jijel', 'Sétif', 'Saïda',
    'Skikda', 'Sidi Bel Abbès', 'Annaba', 'Guelma', 'Constantine', 'Médéa', 'Mostaganem', "M'Sila", 'Mascara', 'Ouargla',
    'Oran', 'El Bayadh', 'Illizi', 'Bordj Bou Arréridj', 'Boumerdès', 'El Tarf', 'Tindouf', 'Tissemsilt', 'El Oued', 'Khenchela',
    'Souk Ahras', 'Tipaza', 'Mila', 'Aïn Defla', 'Naâma', 'Aïn Témouchent', 'Ghardaïa', 'Relizane', 'Timimoun', 'Bordj Badji Mokhtar',
    'Ouled Djellal', 'Béni Abbès', 'In Salah', 'In Guezzam', 'Touggourt', 'Djanet', "El M'Ghair", 'El Meniaa',
]
