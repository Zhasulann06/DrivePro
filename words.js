const rows = `login|Sign in|Войти|Кіру
signup|Create account|Регистрация|Тіркелу
welcome|Welcome back|С возвращением|Қош келдіңіз
join|Customer registration|Регистрация клиента|Клиентті тіркеу
name|Full name|Имя и фамилия|Аты-жөні
email|Email|Электронная почта|Электрондық пошта
password|Password · 8+ characters|Пароль · от 8 символов|Құпиясөз · кемінде 8 таңба
demo|Demo accounts|Тестовые аккаунты|Сынақ аккаунттары
admin|Administrator|Администратор|Әкімші
mechanic|Mechanic|Механик|Механик
customer|Customer|Клиент|Клиент
logout|Sign out|Выйти|Шығу
cases|Repair orders|Заявки на ремонт|Жөндеу өтінімдері
mine|My repairs|Мои ремонты|Менің жөндеу өтінімдерім
calendar|Appointments|Запись на сервис|Сервиске жазылу
history|Repair history|История ремонтов|Жөндеу тарихы
team|Team|Сотрудники|Қызметкерлер
analytics|Performance|Аналитика|Талдау
new|New order|Новая заявка|Жаңа өтінім
vehicle|Vehicle & plate|Автомобиль и номер|Көлік және нөмір
issue|Customer concern|Описание проблемы|Мәселе сипаттамасы
received|Received|Принято|Қабылданды
diagnosing|Diagnosing|Диагностика|Диагностика
waiting|Waiting for approval|На согласовании|Келісу сатысында
repair|In repair|В ремонте|Жөнделуде
ready|Ready for pickup|Готово к выдаче|Алып кетуге дайын
closed|Picked up|Выдано|Берілді
approved|Approved|Одобрено|Мақұлданды
rejected|Rejected|Отклонено|Қабылданбады
replaced|Replaced|Заменено|Ауыстырылды
expired|Expired|Срок истёк|Мерзімі өтті
pending|Pending approval|Ожидает решения|Шешім күтілуде
quote|Repair estimate|Смета ремонта|Жөндеу сметасы
description|Proposed work|Перечень работ|Жұмыс сипаттамасы
cost|Total, KZT|Итого, ₸|Жалпы құны, ₸
send|Send estimate|Отправить смету|Сметаны жіберу
revise|Issue revised estimate|Обновить смету|Сметаны жаңарту
approve|Approve|Одобрить|Мақұлдау
reject|Reject|Отклонить|Бас тарту
confirm|This decision is final. Continue?|Решение окончательное. Продолжить?|Бұл соңғы шешім. Жалғастыру керек пе?
expiry|Valid until|Действует до|Жарамдылық мерзімі
blocked|Repair requires an approved estimate.|Для начала ремонта нужно одобрение сметы.|Жөндеуді бастау үшін сметаны мақұлдау қажет.
start|Start repair|Начать ремонт|Жөндеуді бастау
diagnose|Start diagnostics|Начать диагностику|Диагностиканы бастау
finish|Mark ready for pickup|Готово к выдаче|Алып кетуге дайын
close|Confirm pickup|Подтвердить выдачу|Беруді растау
call|Log status call|Учесть звонок о статусе|Күй туралы қоңырауды тіркеу
events|Activity|Ход ремонта|Жөндеу барысы
previous|Earlier estimates|Прошлые сметы|Алдыңғы сметалар
updated|Updated|Обновлено|Жаңартылды
empty|No orders yet|Заявок пока нет|Өтінімдер әзірге жоқ
archived|Completed orders appear here after pickup.|Здесь появятся заявки после выдачи автомобиля.|Көлік берілгеннен кейін өтінімдер осында көрсетіледі.
book|Book a visit|Записаться|Жазылу
visits|Scheduled visits|Запланированные визиты|Жоспарланған сапарлар
intake|Check in|Принять автомобиль|Көлікті қабылдау
date|Visit date|Дата визита|Келу күні
time|Available hours|Свободное время|Бос уақыт
fullDay|No times left. Choose another date.|Свободных часов нет. Выберите другую дату.|Бос уақыт жоқ. Басқа күнді таңдаңыз.
none|No appointments|Записей нет|Жазбалар жоқ
add|Add mechanic|Добавить механика|Механик қосу
active|Open orders|Активные заявки|Белсенді өтінімдер
work|Workshop|Мастерская|Шеберхана
slot|Time unavailable. Choose another slot.|Время недоступно. Выберите другой час.|Уақыт бос емес. Басқа уақытты таңдаңыз.
duplicate|Email already registered|Почта уже зарегистрирована|Пошта тіркелген
invalid|Check the form fields|Проверьте поля формы|Өрістерді тексеріңіз
denied|Access denied|Доступ запрещён|Қолжетімсіз
credentials|Incorrect email or password|Неверная почта или пароль|Пошта немесе құпиясөз қате
stale|Order changed or estimate expired. Check the latest version.|Заявка изменилась или срок сметы истёк. Проверьте данные.|Өтінім өзгерді немесе смета мерзімі өтті. Деректерді тексеріңіз.
failure|Server unavailable|Сервер недоступен|Сервер қолжетімсіз
saved|Saved|Сохранено|Сақталды
refresh|Refresh|Обновить|Жаңарту
average|Mean decision time|Среднее время решения|Шешім қабылдау уақыты
minutes|min|мин|мин
calls|Status calls per closed order|Звонки о статусе на выданный авто|Берілген көлікке шаққандағы қоңыраулар
independent|Independent completion|Самостоятельное выполнение|Өз бетімен орындау
target|Goal vs baseline|Цель к базовому периоду|Бастапқы кезеңге қатысты мақсат
observations|Customer observation|Наблюдение за клиентом|Клиентті бақылау
help|Record the latest attempt at both tasks, deciding on a quote and checking the repair status.|Укажите результат последней попытки решить по смете и проверить статус ремонта.|Смета бойынша шешім қабылдау және жөндеу күйін тексеру әрекетінің соңғы нәтижесін белгілеңіз.
yes|Both completed independently|Обе задачи без помощи|Екеуін де өзі орындады
no|Assisted or incomplete|С помощью или не завершено|Көмек алды немесе аяқтамады
save|Save|Сохранить|Сақтау
all|All records · test data|Все записи · тестовые данные|Барлық жазбалар · сынақ деректері
issued|Issued|Выдано смет|Берілген смета
decided|Decided|С решением|Шешім қабылданған
excluded|Excluded|Исключено|Есепке алынбаған
sample|Sample size|Размер выборки|Іріктеме көлемі
progress|Repair progress|Этапы ремонта|Жөндеу кезеңдері
select|Select customer|Выберите клиента|Клиентті таңдаңыз
back|Back|Назад|Артқа
newVisit|Schedule a service visit|Записаться на сервис|Сервиске жазылу
control|Service workspace|Управление сервисом|Сервисті басқару
tagline|From check-in to pickup.|От приёмки до выдачи.|Қабылдаудан бастап көлікті беруге дейін.`
export function dictionary(lang) {
  const index = ['en','ru','kk'].indexOf(lang)+1
  return Object.fromEntries(rows.split('\n').map(line=>{
    const fields=line.split('|')
    return [fields[0],fields[index]]
  }))
}
