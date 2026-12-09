function cell(value) {
    let text = value === null || value === undefined ? '' : String(value)
    // Stop spreadsheet programs from running text that starts like a formula
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export function downloadCsv(filename, columns, rows) {
    const header = columns.map((c) => cell(c.label)).join(',')
    const lines = rows.map((row) => columns.map((c) => cell(c.value(row))).join(','))
    const blob = new Blob(['\ufeff' + [header, ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8;' })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
}