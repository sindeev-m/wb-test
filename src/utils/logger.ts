import env from '#config/env/env.js'
import log4js from 'log4js'

log4js.configure({
    appenders: {
        console: { type: 'console' },
        file: { 
            type: 'file', 
            filename: 'logs/app.log',
            maxLogSize: 10485760,  
            backups: 5
        }
    },
    categories: {
        default: { 
            appenders: ['console', 'file'], 
            level: env.NODE_ENV === 'production' ? 'info' : 'debug' 
        }
    }
})

const logger = log4js.getLogger()
export default logger