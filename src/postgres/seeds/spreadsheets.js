import env from '#config/env/env.js'

/**
 * @param {import("knex").Knex} knex
 * @returns {Promise<void>}
 */
export async function seed(knex) {

    const defaultIds = env.GOOGLE_SPREADSHEET_DEFAULT_IDS

    if(defaultIds.length === 0) {
        return
    }
    console.log(defaultIds)

    await knex("spreadsheets")
        .insert(defaultIds.map(id=>({spreadsheet_id: id})))
        .onConflict(["spreadsheet_id"])
        .ignore();
}
