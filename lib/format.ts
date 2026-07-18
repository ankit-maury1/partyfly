export function formatDisplaySlug(str: string): string {
    if (typeof str !== 'string' || !str) return '';
    
    // Remove the trailing -shortId if it exists (e.g., -b2729d)
    const withoutId = str.replace(/-[a-f0-9]{6}$/i, '');
    
    // Replace hyphens with spaces and capitalize each word
    return withoutId.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' ');
}

export function slugify(text: string): string {
    if (!text || typeof text !== 'string') return '';
    return text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}

export function getServiceUrlSlug(service: { title?: string; slug?: string; shortId?: string } | string | null | undefined): string {
    if (!service) return '';
    if (typeof service === 'string') return service;
    
    const baseSlug = service.title ? slugify(service.title) : (service.slug || '');
    const shortId = service.shortId || '';
    
    if (baseSlug && shortId) {
        if (baseSlug.endsWith(`-${shortId}`)) {
            return baseSlug;
        }
        return `${baseSlug}-${shortId}`;
    }
    return shortId || baseSlug;
}

