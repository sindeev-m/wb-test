import cron from 'node-cron'
import env from '#config/env/env.js'
import logger from '#utils/logger.js'
import WbService  from './wb.service.js'
import GoogleSheetsService from './google-sheets.service.js'
import Tariff from '#types/interfaces/tariff.interface.js'

export class SchedulerService {
    private wbService: WbService
    private googleSheetsService: GoogleSheetsService
    private task: cron.ScheduledTask | null = null

    constructor() {
        this.wbService = new WbService()
        this.googleSheetsService = new GoogleSheetsService()
    }

    private async fetchAndSaveTariffs(): Promise<void> {
        try {
            logger.info('Запуск задачи: получение тарифов из API WB')
            const tariffs = await this.wbService.fetchTariffs()
            await this.wbService.saveTariffsForToday(tariffs)
            logger.info('Задача выполнена: получение тарифов из API WB')
        } catch (error) {
            logger.error('Ошибка в задаче (fetch tariffs):', error)
        }
    }

 
    private async updateGoogleSheets(): Promise<void> {

        try {

            logger.info('Запуск задачи: обновление Google Sheets')
            const tariffs: Tariff[] = await this.wbService.getActualTariffs()
            await this.googleSheetsService.updateAllSpreadsheets(tariffs)
            logger.info('Задача выполнена: обновление Google Sheets')

        } catch (error) {
            logger.error('Ошибка в задаче (обновление Google Sheets):', error)
        }
    }


    start(): void {
        const schedule = env.CRON_SCHEDULE || '0 * * * *' 

        logger.info(`Запуск планировщика с расписанием: ${schedule}`)

        this.task = cron.schedule(schedule, async () => {

            try {

                await this.fetchAndSaveTariffs()
                await this.updateGoogleSheets()
                
            } catch (error) {
                logger.error('Ошибка в задаче:', error)
            }
        })

        this.fetchAndSaveTariffs()
            .then(() => this.updateGoogleSheets())
            .catch(error => logger.error('Ошибка в начальном выполнении задачи:', error))
    }


    stop(): void {
        
        if (this.task) {
            this.task.stop()
            logger.info('Планировщик остановлен')
        }
    }
    
}