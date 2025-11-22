import env from '#config/env/env.js'
import WbResponse from '#types/interfaces/wb-response.interface.js'
import WbWarehouse from '#types/interfaces/wb-warehouse.interface.js'
import logger from '#utils/logger.js'
import knex from '#postgres/knex.js'
import { Knex } from 'knex'
import Tariff from '#types/interfaces/tariff.interface.js'

export default class WbService {

    private readonly token: string | undefined

    constructor() {
       this.token = env.WB_API_TOKEN
       if(!this.token){
            logger.warn('WB_API_TOKEN не установлен')
       }
    }
    
    
    private parseDecimal(value: string | null): number | null {
        if (!value || value === '-' || value.trim() === '') {
            return null
        }
        const parsed = parseFloat(value.replace(',', '.'))
        return isNaN(parsed) ? null : parsed
    }

    private parseInt(value: string |  null): number | null {
        if (!value || value === '-' || value.trim() === '') {
            return null
        }
        const parsed =  parseInt(value, 10)
        return isNaN(parsed) ? null : parsed
    }

 
    private parseDate(value: string | null): string | null {
        if (!value || value.trim() === '') {
            return null
        }
        return  value
    }



    async fetchTariffs(date = null) : Promise<WbResponse> {

        if(!this.token) {
            throw new Error('WB_API_TOKEN не установлен')
        }

        try{

            let fetchDate = date || new Date().toISOString().split('T')[0]
        
            const response = await fetch(`https://common-api.wildberries.ru/api/v1/tariffs/box?date=${fetchDate}`, {
                headers: {
                    'Authorization': `Bearer ${this.token}`,
                    'Content-Type': 'application/json'
                }
            })

            if (!response.ok) {
                throw new Error(`Не получилось получить тарифы из API: ${response.statusText}`)
            }

            const responseData : WbResponse = (await response.json())
            logger.info(`Тарифы успешно получены: (${responseData.response?.data?.warehouseList?.length} складов)`)
            return responseData

        } catch (error) {
            logger.error(error)
            throw error
        }
    }


    async saveTariffsForToday(wbResponse: WbResponse): Promise<Tariff[] | null> {

        try{

        const today = new Date().toISOString().split('T')[0]
 
        const { warehouseList, dtNextBox, dtTillMax } = wbResponse.response.data

        const tariffs: Tariff[] = warehouseList.map( (warehouse: WbWarehouse) => {
                    return {
                        date: today,
                        warehouse_name: warehouse.warehouseName,
                        geo_name: warehouse.geoName || null,
                        box_delivery_base: this.parseDecimal(warehouse.boxDeliveryBase),
                        box_delivery_coef_expr: this.parseInt(warehouse.boxDeliveryCoefExpr),  
                        box_delivery_liter: this.parseDecimal(warehouse.boxDeliveryLiter),
                        box_delivery_marketplace_base: this.parseDecimal(warehouse.boxDeliveryMarketplaceBase),
                        box_delivery_marketplace_coef_expr: this.parseInt(warehouse.boxDeliveryMarketplaceCoefExpr),
                        box_delivery_marketplace_liter: this.parseDecimal(warehouse.boxDeliveryMarketplaceLiter),
                        box_storage_base: this.parseDecimal(warehouse.boxStorageBase),
                        box_storage_coef_expr: this.parseInt(warehouse.boxStorageCoefExpr),  
                        box_storage_liter: this.parseDecimal(warehouse.boxStorageLiter),
                        dt_next_box: this.parseDate(dtNextBox),
                        dt_till_max: this.parseDate(dtTillMax)
                    }
            })

            if(!tariffs.length) {
                logger.warn('Нет тарифов для сохранения')
                return null
            }

            await knex.transaction(async (trx: Knex.Transaction) => {
                await trx('tariffs').where({ date: today }).delete()
                await trx('tariffs').insert(tariffs)          
                logger.info(`Тарифы успешно сохранены: ${tariffs.length}`)
            })

            return tariffs


        } catch (error) {
            logger.error(error)
            throw error
        }
    }



   public async getActualTariffs(date?: string): Promise<Tariff[]> {

        try {

            let filterDate = date 

            if(!filterDate) {
            const latestDate = await knex('tariffs')
                .max('date as max_date')
                .first()

                if (!latestDate?.max_date) {
                    return []
                } else {
                    filterDate = latestDate.max_date
                }
            }
 
            const allTariffs = await knex('tariffs')
                .where('date', filterDate)
                .select('*')
                .orderByRaw('box_storage_coef_expr ASC NULLS LAST, warehouse_name ASC')

         
            return allTariffs
        } catch (error) {
            logger.error(error)
            return []
        }

    }



}