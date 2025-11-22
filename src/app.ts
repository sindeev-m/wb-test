import env from '#config/env/env.js'
import knex, { migrate, seed } from '#postgres/knex.js'
import { SchedulerService } from '#services/schedule.service.js'
import logger from '#utils/logger.js'
import { createServer } from 'http'



//Очистить все миграции
/*
const migrations = await knex.migrate.list()
for (const migration of migrations[0]) { 
    await migrate.down(migration.name)
}
*/

try {
    await migrate.latest()
    await seed.run()
    console.log('All migrations and seeds have been run')
} catch (error) {
    logger.error('Ошибка при выполнении миграции:', error)
}


const schedulerService = new SchedulerService()
schedulerService.start()



const server = createServer((req, res) => {
    res.writeHead(200, {
        'Content-Type': 'text/plain; charset=utf-8',
        'Content-Length': Buffer.byteLength('Сервер запущен', 'utf8')
    })
    res.end('Сервер запущен', 'utf8')
})

const PORT = env.APP_PORT || 5000

server.listen(PORT, () => {
    logger.info(`Сервер запущен на порту ${PORT}`)
})
 