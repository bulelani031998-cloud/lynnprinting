// build(from, to) must return a Supabase query ending in .range(from, to)
export async function fetchAll(build, pageSize = 1000, maxPages = 10) {
    let all = []

    for (let page = 0; page < maxPages; page++) {
        const from = page * pageSize
        const { data, error } = await build(from, from + pageSize - 1)
        if (error) throw error
        all = all.concat(data)
        if (data.length < pageSize) break
    }

    return all
}