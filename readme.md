# Инструкция для запуска  

Необходимо создать файл `.env` на базе файла `example.env` в корне проекта.  

```bash
cp example.env .env
```
  
В файле `example.env` уже есть ID и ссылки для двух заранее созданных документов. Если будете создавать свои, убедитесь, что у них есть доступ на запись для всех или для вашего service account.  
Также, пожалуйста, убедитесь, что данные GOOGLE_PRIVATE_KEY, GOOGLE_SERVICE_ACCOUNT_EMAIL и WB_API_TOKEN указаны корректно.  

  
## Команда для запуска  

Запуск в фоновом режиме:  

```bash
docker compose up -d --build
```  

Запуск с выводом логов в консоль  
```bash
docker compose up --build
```  

Остановка  
```bash
docker compose down
```

