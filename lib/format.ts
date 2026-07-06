export function formatDisplaySlug(str: string): string {
    if (typeof str !== 'string' || !str) return '';
    
    // Remove the trailing -shortId if it exists (e.g., -b2729d)
    const withoutId = str.replace(/-[a-f0-9]{6}$/i, '');
    
    // Replace hyphens with spaces and capitalize each word
    return withoutId.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' ');
}
