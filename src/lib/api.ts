const base = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')
export const apiBase = base

export class ApiError extends Error {
    status: number

    constructor(message: string, status: number) {
        super(message);
        this.status = status
    }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
    const response = await fetch(`${base}/api${path}`, {
        ...init,
        credentials: 'include',
        headers: {...(init.body ? {'Content-Type': 'application/json'} : {}), ...init.headers}
    })
    if (!response.ok) {
        let message = `Request failed (${response.status})`;
        try {
            message = (await response.json()).error || message
        } catch {
        }
        throw new ApiError(message, response.status)
    }
    if (response.status === 204) return undefined as T
    return response.json() as Promise<T>
}

export const saveResource = (key: string, data: unknown) => api<{ data: unknown }>(`/workspace/${key}`, {
    method: 'PUT',
    body: JSON.stringify({data})
})
export const loadResource = <T, >(key: string) => api<{ data: T | null }>(`/workspace/${key}`)

export async function downloadApiFile(path: string) {
    const response = await fetch(`${base}/api${path}`, {credentials: 'include'})
    if (!response.ok) {
        let message = 'The report could not be downloaded.';
        try {
            message = (await response.json()).error || message
        } catch {
        }
        throw new ApiError(message, response.status)
    }
    const blob = await response.blob(), url = URL.createObjectURL(blob), anchor = document.createElement('a')
    anchor.href = url;
    anchor.download = 'tms-report.csv';
    anchor.click();
    URL.revokeObjectURL(url)
}
