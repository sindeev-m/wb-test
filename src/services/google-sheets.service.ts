import { google } from 'googleapis'
import env from '#config/env/env.js'
import knex from '#postgres/knex.js'
import logger from '#utils/logger.js'
import Tariff from '#types/interfaces/tariff.interface.js'


export default class GoogleSheetsService {
    private sheets: any
    private readonly sheetName = 'stocks_coefs'

    constructor() {
        this.initializeAuth()
    }

    private initializeAuth() {
        try {
            const auth = new google.auth.JWT({
                email: env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
                key: env.GOOGLE_PRIVATE_KEY,
                scopes: ['https://www.googleapis.com/auth/spreadsheets']
            })

            this.sheets = google.sheets({ version: 'v4', auth })
            logger.info('Google Sheets API иниализирован')
        } catch (error) {
            logger.error('Не удалось иниализировать Google Sheets auth:', error)
            throw error
        }
    }


    async getSpreadsheetIds(): Promise<string[]> {
        try {

            const records = await knex('spreadsheets')
                .select('spreadsheet_id')

            return records.map(r => r.spreadsheet_id)

        } catch (error) {
            logger.error('Не удалось получить spreadsheet IDs из DB:', error)
            return []
        }

    }


    private normalizeDecimal(value: string | null, emptyValue: string = '-'): string | null {

      try{
    
        if(value === null) {
            return emptyValue
        }

        let normalizedValue = value.trim()
        normalizedValue = normalizedValue.replace('.', ',')
        if(!normalizedValue) {
            return emptyValue
        }

        return normalizedValue

      } catch (error) {
        return value
      }

    }


    async updateSpreadsheet(spreadsheetId: string, tariffs: any[]): Promise<void> {

        try {
            const sheetExists = await this.ensureSheetExists(spreadsheetId)
            if (!sheetExists) {
                return
            }

            const headers = [
                'Дата',
                'Склад',
                'География',
                'Доставка (база)',
                'Доставка (коэф)',
                'Доставка (литр)',
                'Доставка МП (база)',
                'Доставка МП (коэф)',
                'Доставка МП (литр)',
                'Хранение (база)',
                'Хранение (коэф)',
                'Хранение (литр)',
                'Дата до',
                'Дата след. короба'
            ]


            const rows = tariffs.map(t => [
                t.date,
                t.warehouse_name || '',
                t.geo_name || '',
                this.normalizeDecimal(t.box_delivery_base),
                t.box_delivery_coef_expr || '-',
                this.normalizeDecimal(t.box_delivery_liter),
                this.normalizeDecimal(t.box_delivery_marketplace_base),
                t.box_delivery_marketplace_coef_expr || '-',
                this.normalizeDecimal(t.box_delivery_marketplace_liter),
                this.normalizeDecimal(t.box_storage_base) || '-',
                t.box_storage_coef_expr || '-',
                this.normalizeDecimal(t.box_storage_liter),
                t.dt_till_max || '',
                t.dt_next_box || ''
                
            ])

            const values = [headers, ...rows]

            await this.sheets.spreadsheets.values.clear({
                spreadsheetId,
                range: `${this.sheetName}!A2:Z1000`
            })

            await this.sheets.spreadsheets.values.update({
                spreadsheetId,
                range: `${this.sheetName}!A1`,
                valueInputOption: 'USER_ENTERED',
                resource: { values }
            })

            logger.info(`Обновлен spreadsheet ${spreadsheetId} с ${tariffs.length} записями тарифов`)
        
        } catch (error) {
            logger.error(`Не удалось обновить spreadsheet ${spreadsheetId}:`, error)
            throw error
        }

    }


    
    private async ensureSheetExists(spreadsheetId: string): Promise<boolean> {

        try {
            const spreadsheet = await this.sheets.spreadsheets.get({
                spreadsheetId
            })
 
            if (!spreadsheet.data) {
                throw new Error(`Spreadsheet ${spreadsheetId} не найден или недоступен`)
            }

            const sheetExists = spreadsheet.data.sheets?.some(
                (sheet: any) => sheet.properties.title === this.sheetName
            )

            if (!sheetExists) {
                await this.sheets.spreadsheets.batchUpdate({
                    spreadsheetId,
                    resource: {
                        requests: [{
                            addSheet: {
                                properties: {
                                    title: this.sheetName
                                }
                            }
                        }]
                    }
                })

                logger.info(`Создан sheet ${this.sheetName} в spreadsheet ${spreadsheetId}`)
            }

            return true

        } catch (error: any) {
            if(error.code === 404) {
                logger.error(`Spreadsheet ${spreadsheetId} не найден или недоступен`)
            }
            logger.error(`Не удалось создать sheet в ${spreadsheetId}:`, error.message)
            return false
        }

    }

    
    async updateAllSpreadsheets(tariffs: Tariff[]): Promise<void> {
     
        if (tariffs.length === 0) {
            logger.warn('Нет тарифов для обновления')
            return
        }

        const spreadsheetIds = await this.getSpreadsheetIds()  
        if (spreadsheetIds.length === 0) {
            logger.warn('Не настроены Google spreadsheets')
            return
        }

        for (const spreadsheetId of spreadsheetIds) {
            try {
                await this.updateSpreadsheet(spreadsheetId, tariffs)
            } catch (error) {
                logger.error(`Не удалось обновить spreadsheet ${spreadsheetId}:`, error)
            }
        }

    }

}