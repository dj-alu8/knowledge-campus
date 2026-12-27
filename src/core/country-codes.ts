/** 底圖（Natural Earth）對少數地區使用自己的代碼，其餘等同 ISO 3166-1 alpha-3。底圖代碼 → ISO */
export const MAP_CODES: Record<string, string> = { SDS: 'SSD', SAH: 'ESH', PSX: 'PSE', ALD: 'ALA', KOS: 'XKS' }
/** 兩種寫法統一成同一個，才能互相比對 */
export const isoCode = (code: string): string => MAP_CODES[code] ?? code
