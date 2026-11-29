#!/usr/bin/env python3
"""Builds prisma/seed-data/products.json and categories.json (the demo catalogue).

Every product image is a real photograph from Unsplash (see seed-data/photo-credits.json).
Products are sample data for a fresh store: replace or edit them from the admin dashboard.
"""
import json

S = lambda *rows: [{"key": a, "keyEn": b, "value": v} for a, b, v in rows]

P = []
def add(slug, cat, img, price, compare, stock, sku, brand, ar, ar_d, en, en_d, specs, tags, featured=False):
    P.append({
        "slug": slug, "category": cat, "price": price, "compareAtPrice": compare, "stock": stock, "sku": sku, "brand": brand,
        "featured": featured, "title": ar, "description": ar_d,
        "translations": {"en": {"title": en, "description": en_d}},
        "specs": specs, "tags": tags, "image": f"/img/photos/{img}.webp",
    })

# ---------- boards ----------
add("arduino-uno-r3-compatible", "boards", "uno-compatible", 450, 520, 140, "UNO-R3-CH340", None,
    "بوردة أونو R3 متوافقة مع أردوينو (CH340)", "أشهر بوردة لبداية أي مشروع إلكترونيات. شغالة مع Arduino IDE وكل المكتبات، ومعاها كابل USB للبرمجة والتغذية.",
    "Arduino-compatible UNO R3 board (CH340)", "The go-to board for a first electronics project. Works with the Arduino IDE and every library, with a USB cable for programming and power.",
    S(("المتحكم", "Microcontroller", "ATmega328P"), ("جهد التشغيل", "Operating voltage", "5V"), ("مداخل ومخارج رقمية", "Digital I/O", "14 / 6 PWM"), ("مداخل تناظرية", "Analog inputs", "6"), ("شريحة USB", "USB chip", "CH340")),
    "arduino,uno,اردوينو,أردوينو,board", True)
add("arduino-uno-r3-original", "boards", "uno-original", 1650, None, 18, "A000066", "Arduino",
    "أردوينو أونو R3 الأصلي (صناعة إيطاليا)", "البوردة الأصلية من Arduino بشريحة ATmega16U2 للـ USB. اختيار المعامل ومشاريع التخرج اللي محتاجة ثبات وضمان.",
    "Arduino UNO R3 original (made in Italy)", "The original board from Arduino with an ATmega16U2 USB chip. The pick for labs and graduation projects that need reliability.",
    S(("المتحكم", "Microcontroller", "ATmega328P"), ("جهد التشغيل", "Operating voltage", "5V"), ("ذاكرة الفلاش", "Flash", "32 KB"), ("سرعة الساعة", "Clock", "16 MHz"), ("شريحة USB", "USB chip", "ATmega16U2")),
    "arduino,uno,original,اصلي", True)
add("arduino-mega-2560", "boards", "mega-2560", 950, 1100, 46, "MEGA-2560-R3", None,
    "بوردة ميجا 2560 R3 متوافقة مع أردوينو", "54 مدخل ومخرج رقمي و16 مدخل تناظري للمشاريع الكبيرة: طابعات ثلاثية وروبوتات وأنظمة فيها حساسات كتير.",
    "Arduino-compatible Mega 2560 R3", "54 digital and 16 analog pins for big builds: 3D printers, robots and systems with many sensors.",
    S(("المتحكم", "Microcontroller", "ATmega2560"), ("مداخل ومخارج رقمية", "Digital I/O", "54 / 15 PWM"), ("مداخل تناظرية", "Analog inputs", "16"), ("ذاكرة الفلاش", "Flash", "256 KB")),
    "arduino,mega,2560,ميجا")
add("esp32-devkit-v1", "boards", "esp32-devkit", 380, 450, 112, "ESP32-DEVKIT-V1", None,
    "بوردة ESP32 DevKit واي فاي وبلوتوث", "معالج ثنائي النواة بسرعة 240 ميجاهرتز مع واي فاي وبلوتوث في بوردة واحدة. الأنسب لمشاريع إنترنت الأشياء والتحكم من الموبايل.",
    "ESP32 DevKit with Wi-Fi and Bluetooth", "A 240 MHz dual-core processor with Wi-Fi and Bluetooth on one board. Best for IoT projects and phone-controlled builds.",
    S(("المعالج", "Processor", "Xtensa LX6 ×2, 240 MHz"), ("الذاكرة", "Flash", "4 MB"), ("الاتصال", "Connectivity", "Wi-Fi + Bluetooth 4.2"), ("جهد المنطق", "Logic level", "3.3V")),
    "esp32,wifi,iot,واي فاي", True)
add("raspberry-pi-4-4gb", "boards", "rpi4", 4200, 4600, 9, "RPI4-4GB", "Raspberry Pi",
    "رازبيري باي 4 موديل B رام 4 جيجا", "كمبيوتر كامل في حجم الكارت: لينكس، شاشتين 4K، وإيثرنت جيجابت. لمشاريع الرؤية بالكمبيوتر والسيرفرات الصغيرة.",
    "Raspberry Pi 4 Model B, 4 GB RAM", "A full computer the size of a card: Linux, dual 4K displays and gigabit Ethernet. For computer-vision projects and small servers.",
    S(("المعالج", "Processor", "Cortex-A72 ×4, 1.5 GHz"), ("الرام", "RAM", "4 GB"), ("الشاشة", "Display", "2× micro-HDMI 4K"), ("الاتصال", "Connectivity", "Wi-Fi 5, Bluetooth 5, Gigabit LAN")),
    "raspberry,pi,رازبيري,راسبيري")

# ---------- sensors ----------
add("hc-sr04-ultrasonic", "sensors", "hc-sr04", 65, 80, 210, "HC-SR04", None,
    "حساس مسافة بالموجات فوق الصوتية HC-SR04", "بيقيس المسافة من 2 سم لـ 4 متر. أساسي في عربيات تفادي العوائق وحساسات الركن ومستوى الخزانات.",
    "HC-SR04 ultrasonic distance sensor", "Measures 2 cm to 4 m. A staple for obstacle-avoiding cars, parking sensors and tank-level meters.",
    S(("المدى", "Range", "2–400 cm"), ("الدقة", "Accuracy", "±3 mm"), ("الجهد", "Voltage", "5V")),
    "ultrasonic,distance,hc-sr04,حساس مسافة", True)
add("dht11-temperature-humidity", "sensors", "dht11", 75, None, 160, "DHT11", None,
    "حساس حرارة ورطوبة DHT11", "قراءة رقمية للحرارة والرطوبة على سلك واحد. لمشاريع الطقس والبيوت الذكية والصوب.",
    "DHT11 temperature and humidity sensor", "Digital temperature and humidity on a single wire. For weather stations, smart homes and greenhouses.",
    S(("الحرارة", "Temperature", "0–50 °C ±2"), ("الرطوبة", "Humidity", "20–90% ±5"), ("الجهد", "Voltage", "3.3–5V")),
    "dht11,temperature,humidity,حرارة,رطوبة")
add("mpu6050-gyro-accelerometer", "sensors", "mpu6050", 150, 180, 74, "GY-521", None,
    "حساس جيروسكوب وتسارع MPU6050", "6 محاور (جيروسكوب + تسارع) على I2C. للدرونز والروبوتات اللي بتوزن نفسها وقياس الحركة.",
    "MPU6050 gyroscope and accelerometer", "Six axes (gyro + accelerometer) over I2C. For drones, self-balancing robots and motion tracking.",
    S(("المحاور", "Axes", "6"), ("الواجهة", "Interface", "I2C"), ("الجهد", "Voltage", "3.3–5V")),
    "mpu6050,gyro,accelerometer,جيروسكوب")
add("bme680-environment-sensor", "sensors", "bme680", 650, None, 22, "BME680", None,
    "حساس بيئة BME680 (حرارة، رطوبة، ضغط، جودة هوا)", "أربع قراءات في حساس واحد صغير، منها جودة الهوا (VOC). لمحطات الطقس المتقدمة وأجهزة مراقبة الهوا.",
    "BME680 environment sensor (temperature, humidity, pressure, air quality)", "Four readings in one tiny sensor, including air quality (VOC). For advanced weather stations and air monitors.",
    S(("القراءات", "Readings", "T, RH, P, VOC"), ("الواجهة", "Interface", "I2C / SPI"), ("الجهد", "Voltage", "3.3–5V")),
    "bme680,air quality,pressure,ضغط")

# ---------- modules ----------
add("relay-module-1ch", "modules", "relay-1ch", 60, None, 190, "RLY-1CH-5V", None,
    "موديول ريلاي قناة واحدة 5 فولت", "شغّل وطفّي أجهزة 220 فولت من الأردوينو أو ESP32 بأمان. معزول وفيه ليد بيوضح الحالة.",
    "1-channel 5V relay module", "Switch 220 V appliances from an Arduino or ESP32 safely. Opto-isolated with a status LED.",
    S(("الحمل", "Load", "10A 250VAC"), ("التحكم", "Control", "5V"), ("العزل", "Isolation", "Optocoupler")),
    "relay,ريلاي,module")
add("lcd-16x2-i2c", "modules", "lcd-16x2", 180, 210, 95, "LCD1602-I2C", None,
    "شاشة LCD 16×2 مع موديول I2C", "شاشة زرقا بإضاءة خلفية، بتتوصل بسلكين بس عن طريق I2C. لعرض القراءات والقوائم.",
    "16×2 LCD with I2C backpack", "Blue backlit display wired with just two data pins over I2C. For readings and menus.",
    S(("الحروف", "Characters", "16 × 2"), ("الواجهة", "Interface", "I2C (0x27)"), ("الجهد", "Voltage", "5V")),
    "lcd,display,i2c,شاشة")
add("oled-display-i2c", "modules", "oled-096", 190, None, 88, "OLED-SSD1306", None,
    "شاشة OLED صغيرة I2C", "شاشة OLED حادة بتباين عالي ومن غير إضاءة خلفية، مناسبة للساعات والقياسات والرسومات البسيطة.",
    "Small I2C OLED display", "A crisp, high-contrast OLED with no backlight, great for clocks, gauges and simple graphics.",
    S(("الدقة", "Resolution", "128 × 64"), ("المتحكم", "Driver", "SSD1306"), ("الواجهة", "Interface", "I2C")),
    "oled,display,ssd1306,شاشة")

# ---------- components ----------
add("resistor-kit-600", "components", "resistor-kit", 120, 150, 130, "RES-KIT-600", None,
    "طقم مقاومات 600 قطعة (30 قيمة)", "من 10 أوم لـ 1 ميجا، مقسّمة ومتعلّمة. أول حاجة لازم تكون على بنش أي طالب إلكترونيات.",
    "Resistor kit, 600 pieces (30 values)", "From 10 Ω to 1 MΩ, sorted and labelled. The first thing every electronics student needs on the bench.",
    S(("العدد", "Pieces", "600"), ("القيم", "Values", "30"), ("القدرة", "Power", "1/4 W")),
    "resistor,kit,مقاومات")
add("led-assortment-200", "components", "led-kit", 95, None, 160, "LED-5MM-200", None,
    "طقم ليدات 5 مم 200 قطعة", "خمس ألوان في علبة منظمة: أحمر وأخضر وأزرق وأصفر وأبيض.",
    "5 mm LED assortment, 200 pieces", "Five colours in a sorted box: red, green, blue, yellow and white.",
    S(("العدد", "Pieces", "200"), ("المقاس", "Size", "5 mm"), ("الألوان", "Colours", "5")),
    "led,ليد,ليدات")
add("jumper-wires-120", "components", "jumper-wires", 75, 90, 240, "JMP-120", None,
    "أسلاك جمبر 120 سلك (ذكر-ذكر / ذكر-أنثى / أنثى-أنثى)", "40 سلك من كل نوع بطول 20 سم. بتتفصل من بعض حسب احتياجك.",
    "Jumper wires, 120 pieces (M-M / M-F / F-F)", "40 of each type, 20 cm long. Peel off as many as you need.",
    S(("العدد", "Pieces", "120"), ("الطول", "Length", "20 cm")),
    "jumper,wires,اسلاك,جمبر")
add("capacitor-kit", "components", "capacitor-kit", 140, None, 70, "CAP-KIT", None,
    "طقم مكثفات إلكتروليتية وسيراميك", "أشهر القيم من 10 بيكو لـ 1000 ميكرو في علبة واحدة.",
    "Electrolytic and ceramic capacitor kit", "The common values from 10 pF to 1000 µF in one box.",
    S(("العدد", "Pieces", "300"), ("المدى", "Range", "10 pF – 1000 µF")),
    "capacitor,مكثفات")
add("arcade-buttons-8", "components", "arcade-buttons", 160, None, 40, "BTN-ARC-8", None,
    "أزرار أركيد ملونة 30 مم (8 قطع)", "أزرار كبيرة متينة بألوان مختلفة، لألعاب الأركيد ولوحات التحكم والمشاريع التفاعلية.",
    "Coloured 30 mm arcade buttons (8 pieces)", "Big, sturdy buttons in mixed colours for arcade builds, control panels and interactive projects.",
    S(("العدد", "Pieces", "8"), ("القطر", "Diameter", "30 mm")),
    "buttons,arcade,زراير,ازرار")

# ---------- motors & robotics ----------
add("stepper-motor-geared", "motors-robotics", "stepper-motor", 220, None, 38, "STP-GEAR-12V", None,
    "موتور ستيبر بترس 12 فولت", "حركة دقيقة بخطوات محسوبة، مناسب للطابعات والكاميرات المتحركة والأذرع الروبوتية الصغيرة.",
    "Geared 12V stepper motor", "Precise, counted steps for printers, camera sliders and small robot arms.",
    S(("الجهد", "Voltage", "12V"), ("زاوية الخطوة", "Step angle", "1.8°")),
    "stepper,motor,ستيبر,موتور")
add("robot-arm-car-kit", "motors-robotics", "robot-arm-car", 2450, 2800, 14, "KIT-ARM-CAR", None,
    "كيت عربية روبوت بذراع وعجل ميكانم", "عربية بعجل ميكانم بتتحرك في كل الاتجاهات وفوقها ذراع بقابض، مع حساس مسافة وكود جاهز.",
    "Robot car kit with arm and mecanum wheels", "A mecanum-wheel car that moves in every direction with a gripper arm on top, plus a distance sensor and ready code.",
    S(("عدد القطع", "Parts", "46"), ("العجل", "Wheels", "Mecanum ×4"), ("الذراع", "Arm", "4 servos + gripper")),
    "robot,car,kit,روبوت,عربية", True)

# ---------- tools & power ----------
add("digital-multimeter-dt830b", "tools-power", "multimeter", 220, 260, 61, "DT-830B", None,
    "ملتيميتر ديجيتال DT-830B", "فولت وأمبير ومقاومة واختبار دايود. خفيف وسهل للمعمل والبيت.",
    "DT-830B digital multimeter", "Voltage, current, resistance and diode test. Light and easy for the lab and home.",
    S(("الجهد DC", "DC voltage", "200 mV – 600 V"), ("التيار DC", "DC current", "200 µA – 10 A"), ("المقاومة", "Resistance", "200 Ω – 2 MΩ")),
    "multimeter,ملتيميتر,افوميتر")
add("soldering-iron-60w", "tools-power", "soldering-iron", 450, 520, 33, "SLD-60W", None,
    "كاوية لحام 60 وات بحرارة قابلة للضبط", "تسخن في أقل من دقيقة ودرجة حرارة من 200 لـ 450. معاها 5 سنون وحامل.",
    "60W temperature-controlled soldering iron", "Heats in under a minute, 200–450 °C. Comes with five tips and a stand.",
    S(("القدرة", "Power", "60 W"), ("الحرارة", "Temperature", "200–450 °C"), ("السنون", "Tips", "5")),
    "soldering,iron,كاوية,لحام")
add("soldering-station-kit", "tools-power", "soldering-station", 1350, 1500, 12, "SLD-STATION", None,
    "محطة لحام بشاشة مع إيد مساعدة بعدسة", "محطة تحكم في الحرارة، وإيد مساعدة بعدسة مكبرة ومشابك. البنش الكامل للحام البوردات.",
    "Soldering station with helping hands and magnifier", "A temperature-controlled station plus helping hands with a magnifier and clips. A complete bench for board soldering.",
    S(("القدرة", "Power", "60 W"), ("الحرارة", "Temperature", "200–480 °C"), ("في العلبة", "In the box", "Station, iron, helping hands, sponge")),
    "soldering,station,محطة لحام")

# ---------- kits ----------
add("arduino-starter-kit", "kits", "starter-kit", 1450, 1650, 40, "KIT-START-24", None,
    "عدّة البداية مع أردوينو (+25 مشروع)", "بوردة أونو وبريدبورد وليدات وحساسات وشاشة وموتورات سيرفو، مع كتيّب 25 مشروع بالعربي والكود.",
    "Arduino starter kit (25+ projects)", "UNO board, breadboards, LEDs, sensors, a display and servo motors, with a 25-project guide and code.",
    S(("عدد القطع", "Parts", "24"), ("المستوى", "Level", "مبتدئ / Beginner"), ("يشمل", "Includes", "UNO R3, LCD 16×2, SG90 ×2, breadboard ×2")),
    "kit,starter,arduino,كيت,مبتدئين", True)
add("arduino-sensors-kit", "kits", "sensors-kit", 950, None, 26, "KIT-SENS-16", None,
    "كيت حساسات أردوينو + ريلاي", "بوردة أونو مع ريلاي وحساسات ضوء وحرارة ومقاومات متغيرة، لتجارب التحكم الأولى.",
    "Arduino sensors and relay kit", "An UNO board with a relay, light and temperature sensors and potentiometers, for first control experiments.",
    S(("عدد القطع", "Parts", "16"), ("المستوى", "Level", "مبتدئ / Beginner")),
    "kit,sensors,relay,كيت حساسات")
add("iot-esp32-kit", "kits", "iot-kit", 1320, 1500, 20, "KIT-IOT-12", None,
    "كيت إنترنت الأشياء IoT مع ESP", "بوردة واي فاي وأردوينو وحساس مية وأسلاك، لمحطة مراقبة متصلة بالإنترنت وتنبيهات على الموبايل.",
    "IoT kit with Wi-Fi board", "A Wi-Fi board, an Arduino, a water sensor and wires for an internet-connected monitor with phone alerts.",
    S(("عدد القطع", "Parts", "12"), ("المستوى", "Level", "متقدم / Advanced")),
    "iot,kit,esp,كيت")

# ---------- laptops ----------
add("laptop-15-i5-8-512", "laptops", "laptop-i5", 26500, 28900, 6, "LTP-I5-12", None,
    "لابتوب 15.6 بوصة كور i5 جيل 12، رام 8 جيجا، SSD 512", "لابتوب للدراسة والبرمجة والتصميم الخفيف، بشاشة Full HD وبطارية تكفي يوم محاضرات.",
    "15.6\" laptop, Core i5 12th gen, 8 GB, 512 GB SSD", "For studying, coding and light design, with a Full HD screen and a battery that lasts a day of lectures.",
    S(("المعالج", "Processor", "Core i5-1235U"), ("الرام", "RAM", "8 GB"), ("التخزين", "Storage", "512 GB SSD"), ("الشاشة", "Display", "15.6\" FHD")),
    "laptop,لابتوب")
add("laptop-15-i7-16-512", "laptops", "laptop-i7", 33500, None, 4, "LTP-I7-16", None,
    "لابتوب 15.6 بوصة كور i7، رام 16 جيجا، SSD 512", "أداء أعلى للمحاكاة والبرامج الهندسية وتشغيل أكتر من برنامج في نفس الوقت.",
    "15.6\" laptop, Core i7, 16 GB, 512 GB SSD", "More power for simulation, engineering software and heavy multitasking.",
    S(("المعالج", "Processor", "Core i7-1255U"), ("الرام", "RAM", "16 GB"), ("التخزين", "Storage", "512 GB SSD")),
    "laptop,لابتوب,i7")

# ---------- laptop accessories ----------
add("aluminium-laptop-stand", "laptop-accessories", "laptop-stand", 450, 550, 55, "STD-ALU", None,
    "ستاند لابتوب ألومنيوم", "بيرفع الشاشة لمستوى العين ويبرّد اللابتوب. ثابت ومناسب لحد 17 بوصة.",
    "Aluminium laptop stand", "Raises the screen to eye level and helps cooling. Stable, fits up to 17 inches.",
    S(("الخامة", "Material", "Aluminium"), ("المقاس", "Fits", "10–17\"")),
    "stand,laptop,ستاند")
add("silent-wireless-mouse", "laptop-accessories", "wireless-mouse", 250, 300, 120, "MSE-SILENT", None,
    "ماوس لاسلكي صامت", "ضغطات من غير صوت عشان المكتبة والمحاضرات، ومستقبل USB صغير.",
    "Silent wireless mouse", "Click without the noise for libraries and lectures, with a tiny USB receiver.",
    S(("الدقة", "DPI", "800–1600"), ("البطارية", "Battery", "AA ×1")),
    "mouse,ماوس")
add("mechanical-keyboard-75", "laptop-accessories", "mech-keyboard", 1450, 1700, 24, "KBD-75-MECH", None,
    "كيبورد ميكانيكال 75% لاسلكي", "كيبورد صغير بمفاتيح ميكانيكال وبلوتوث، للبرمجة والكتابة الطويلة.",
    "75% wireless mechanical keyboard", "A compact mechanical keyboard with Bluetooth, for coding and long writing sessions.",
    S(("الحجم", "Layout", "75%"), ("الاتصال", "Connectivity", "Bluetooth + USB-C")),
    "keyboard,mechanical,كيبورد")
add("usb-hub-7-port", "laptop-accessories", "usb-hub", 450, None, 37, "HUB-7P", None,
    "موزع USB 7 منافذ بمفاتيح", "سبع منافذ USB 3.0 لكل واحد زرار تشغيل، عشان البوردات والفلاشات والماوس مع بعض.",
    "7-port USB hub with switches", "Seven USB 3.0 ports, each with its own switch, for boards, drives and peripherals together.",
    S(("المنافذ", "Ports", "7 × USB 3.0"), ("السرعة", "Speed", "5 Gbps")),
    "usb,hub,موزع")
add("laptop-sleeve-156", "laptop-accessories", "laptop-sleeve", 320, None, 48, "SLV-156", None,
    "جراب لابتوب 15.6 بوصة", "جراب مبطّن بجيب خارجي للشاحن والكشكول.",
    "15.6\" laptop sleeve", "A padded sleeve with an outer pocket for the charger and a notebook.",
    S(("المقاس", "Fits", "up to 15.6\"")),
    "sleeve,laptop,جراب")

# ---------- mobile accessories ----------
add("fast-charger-20w", "mobile-accessories", "fast-charger", 350, None, 80, "CHG-20W", None,
    "شاحن سريع 20 وات", "شاحن حيطة صغير بيشحن الموبايل بسرعة.",
    "20W fast wall charger", "A small wall charger that charges phones quickly.",
    S(("القدرة", "Power", "20 W")),
    "charger,شاحن")
add("power-bank-20000", "mobile-accessories", "power-bank", 850, 950, 64, "PWB-20K", None,
    "باور بانك 20000 مللي أمبير", "يشحن الموبايل 4 مرات تقريبًا، بشحن سريع ومنفذين.",
    "20,000 mAh power bank", "Charges a phone about four times, with fast charging and two ports.",
    S(("السعة", "Capacity", "20,000 mAh"), ("الخرج", "Output", "22.5 W")),
    "power bank,باور بانك")
add("phone-case-carbon", "mobile-accessories", "phone-case", 150, None, 150, "CASE-CARBON", None,
    "جراب موبايل كربون مغناطيسي", "جراب خفيف بملمس كربون وحلقة مغناطيسية للشواحن والحوامل، بألوان كتير.",
    "Magnetic carbon-texture phone case", "A light case with a carbon texture and a magnetic ring for chargers and mounts, in many colours.",
    S(("الألوان", "Colours", "6")),
    "case,جراب")
add("braided-3in1-cable", "mobile-accessories", "braided-cable", 120, None, 210, "CBL-3IN1", None,
    "كابل شحن مضفّر 3 في 1", "Type-C وMicro USB وLightning في كابل واحد مضفّر متين.",
    "Braided 3-in-1 charging cable", "Type-C, Micro USB and Lightning in one tough braided cable.",
    S(("الطول", "Length", "1.2 m"), ("الأطراف", "Connectors", "USB-C, Micro USB, Lightning")),
    "cable,كابل")
add("wireless-earbuds", "mobile-accessories", "earbuds", 900, 1100, 72, "EAR-TWS", None,
    "سماعات لاسلكية في الودن", "سماعات خفيفة بعلبة شحن، 6 ساعات تشغيل و24 ساعة مع العلبة.",
    "Wireless earbuds", "Light earbuds with a charging case: 6 hours of play and 24 with the case.",
    S(("البطارية", "Battery", "6 h + 18 h"), ("البلوتوث", "Bluetooth", "5.3")),
    "earbuds,سماعات")
add("wireless-headphones-anc", "mobile-accessories", "headphones", 1850, 2200, 30, "HDP-ANC", None,
    "سماعة رأس لاسلكية بعزل ضوضاء", "عزل ضوضاء نشط للمذاكرة في الزحمة، و30 ساعة بطارية، ومايك واضح للمحاضرات الأونلاين.",
    "Wireless noise-cancelling headphones", "Active noise cancelling for studying anywhere, 30-hour battery and a clear mic for online lectures.",
    S(("البطارية", "Battery", "30 h"), ("العزل", "Noise cancelling", "Active (ANC)")),
    "headphones,سماعة", True)

# ---------- study tools ----------
add("scientific-calculator", "study-tools", "calculator", 750, None, 90, "CALC-SCI", None,
    "آلة حاسبة علمية برسومات", "مسموح بيها في امتحانات كتير، بتحل معادلات ومصفوفات وبترسم دوال.",
    "Scientific graphing calculator", "Allowed in many exams; solves equations and matrices and plots functions.",
    S(("الشاشة", "Display", "Graphing"),),
    "calculator,حاسبة,اله حاسبة")
add("engineering-drawing-set", "study-tools", "drawing-set", 280, 330, 70, "DRAW-SET", None,
    "طقم أدوات رسم هندسي (برجل وقلم)", "برجل معدن دقيق مع قلم رصاص ميكانيكي، لمواد الرسم الهندسي.",
    "Engineering drawing set (compass and pencil)", "A precise metal compass with a mechanical pencil, for engineering drawing courses.",
    S(("يشمل", "Includes", "Compass, mechanical pencil, leads")),
    "drawing,compass,برجل,رسم هندسي")
add("a4-notebooks-5pack", "study-tools", "notebooks", 175, None, 200, "NB-A4-5", None,
    "كشاكيل A4 سلك 5 قطع", "100 ورقة مسطر في كل كشكول، بسلك يفتح على الآخر.",
    "A4 spiral notebooks, pack of 5", "100 ruled sheets each, with a spiral that opens flat.",
    S(("العدد", "Pieces", "5"), ("الورق", "Sheets", "100")),
    "notebook,كشكول,كشاكيل")
add("desk-lamp", "study-tools", "desk-lamp", 420, None, 45, "LAMP-DESK", None,
    "لمبة مكتب برقبة مرنة", "رقبة بتتلف في أي اتجاه وإضاءة مريحة للعين للمذاكرة بالليل.",
    "Flexible-neck desk lamp", "A neck that bends any way and light that's easy on the eyes for late study.",
    S(("اللمبة", "Bulb", "E27 LED")),
    "lamp,لمبة,اباجورة")
add("highlighters-6", "study-tools", "highlighters", 65, None, 300, "HL-6", None,
    "أقلام هايلايتر 6 ألوان", "ألوان فسفوري واضحة بسن عريض ورفيع.",
    "Highlighters, 6 colours", "Bright fluorescent colours with a chisel tip.",
    S(("العدد", "Pieces", "6"),),
    "highlighter,هايلايتر")

# ---------- bags ----------
add("tech-backpack-hardshell", "bags", "tech-backpack", 1250, 1450, 26, "BAG-TECH", None,
    "شنطة ظهر تقنية بغطاء صلب + شنطة كروس", "غطاء صلب يحمي اللابتوب، وجيوب منظمة للشاحن والكابلات، ومعاها شنطة كروس صغيرة.",
    "Hard-shell tech backpack + sling bag", "A hard shell that protects the laptop, organised pockets for chargers and cables, plus a small sling bag.",
    S(("يناسب", "Fits", "15.6\" laptop")),
    "backpack,شنطة,شنطة ظهر")
add("canvas-leather-backpack", "bags", "canvas-backpack", 950, None, 18, "BAG-CANVAS", None,
    "شنطة ظهر كانفاس بجلد طبيعي", "قماش كانفاس مقاوم للمية مع تفاصيل جلد، بتعيش معاك سنين.",
    "Canvas and leather backpack", "Water-resistant canvas with leather details, built to last for years.",
    S(("الخامة", "Material", "Waxed canvas, leather")),
    "backpack,canvas,شنطة")
add("mini-leather-backpack", "bags", "leather-backpack", 850, None, 20, "BAG-MINI", None,
    "شنطة ظهر جلد صغيرة", "شنطة أنيقة للكلية والخروج، تشيل تابلت وكشكول.",
    "Mini leather backpack", "An elegant bag for campus and going out; fits a tablet and a notebook.",
    S(("الخامة", "Material", "Faux leather")),
    "backpack,leather,شنطة")
add("crossbody-bag", "bags", "crossbody", 380, None, 44, "BAG-CROSS", None,
    "شنطة كروس صغيرة", "للموبايل والمحفظة والمفاتيح، بحزام قابل للضبط.",
    "Small crossbody bag", "For phone, wallet and keys, with an adjustable strap.",
    S(("الحزام", "Strap", "Adjustable")),
    "crossbody,شنطة كروس")

# ---------- watches ----------
add("classic-analog-watch", "watches", "analog-watch", 650, 790, 30, "WTC-CLASSIC", None,
    "ساعة يد كلاسيك بسير جلد", "قرص بسيط وسير جلد بني، مناسبة لكل يوم.",
    "Classic analog watch with leather strap", "A simple dial and brown leather strap for every day.",
    S(("الماكينة", "Movement", "Quartz"), ("السير", "Strap", "Leather")),
    "watch,ساعة")
add("smart-band", "watches", "smart-band", 900, None, 52, "BAND-SMART", None,
    "سمارت باند لقياس النشاط والنوم", "خطوات ونبض ونوم وإشعارات الموبايل، وبطارية أسبوعين.",
    "Smart band for activity and sleep", "Steps, heart rate, sleep and phone notifications, with a two-week battery.",
    S(("البطارية", "Battery", "14 days"), ("مقاومة المية", "Water resistance", "5 ATM")),
    "smart band,سمارت باند")
add("smart-watch-touch", "watches", "smart-watch", 1650, 1900, 21, "WTC-SMART", None,
    "ساعة ذكية بشاشة لمس", "شاشة ملونة كبيرة ومكالمات بلوتوث ومتابعة رياضة.",
    "Touchscreen smartwatch", "A large colour screen, Bluetooth calls and sports tracking.",
    S(("الشاشة", "Display", "1.8\" AMOLED"), ("البطارية", "Battery", "7 days")),
    "smartwatch,ساعة ذكية")

# ---------- eyewear ----------
add("blue-light-glasses", "eyewear", "glasses", 350, None, 60, "EYE-BLUE", None,
    "نضارة حماية من الضوء الأزرق", "إطار معدن خفيف وعدسات بتقلل إجهاد العين قدام الشاشة.",
    "Blue-light glasses", "A light metal frame with lenses that reduce eye strain at the screen.",
    S(("الإطار", "Frame", "Metal")),
    "glasses,نضارة")
add("round-sunglasses", "eyewear", "sunglasses", 420, 500, 46, "EYE-SUN-RND", None,
    "نضارة شمس دائرية بإطار دهبي", "عدسات بولارايزد بتحمي من الوهج، وإطار معدن رفيع.",
    "Round sunglasses with gold frame", "Polarised lenses that cut glare, with a thin metal frame.",
    S(("العدسات", "Lenses", "Polarised UV400")),
    "sunglasses,نضارة شمس")

# ---------- fragrances ----------
add("amber-eau-de-parfum-100", "fragrances", "perfume", 650, 750, 34, "PRF-AMBER-100", None,
    "برفان عنبر 100 مل", "ريحة دافية بنوتات عنبر وفانيليا، ثباتها طويل.",
    "Amber eau de parfum, 100 ml", "A warm scent with amber and vanilla notes and long wear.",
    S(("الحجم", "Size", "100 ml"), ("التركيز", "Concentration", "EDP")),
    "perfume,برفان,عطر")

# ---------- accessories ----------
add("leather-wallet", "accessories", "wallet", 280, None, 70, "ACC-WALLET", None,
    "محفظة جلد طبيعي", "محفظة رفيعة بأماكن للكروت والفلوس.",
    "Genuine leather wallet", "A slim wallet with slots for cards and cash.",
    S(("الخامة", "Material", "Genuine leather")),
    "wallet,محفظة")
add("stone-bead-bracelet", "accessories", "bracelet", 120, None, 90, "ACC-BEAD", None,
    "أسورة خرز أحجار", "خرز أحجار طبيعية على أستك مرن.",
    "Stone bead bracelet", "Natural stone beads on an elastic cord.",
    S(("المقاس", "Size", "Elastic")),
    "bracelet,اسورة,اساور")
add("cotton-baseball-cap", "accessories", "cap", 180, None, 110, "ACC-CAP", None,
    "كاب قطن قابل للضبط", "قطن خفيف وظهر بيتظبط على المقاس.",
    "Adjustable cotton cap", "Light cotton with an adjustable back.",
    S(("الخامة", "Material", "Cotton")),
    "cap,كاب")

C = [
  ("boards", "HARDWARE", "بوردات التطوير", "Development boards", "Cartes de développement", "Placas de desarrollo", "Entwicklungsboards", "Geliştirme kartları", "cpu", "uno-original"),
  ("sensors", "HARDWARE", "حساسات", "Sensors", "Capteurs", "Sensores", "Sensoren", "Sensörler", "radar", "hc-sr04"),
  ("modules", "HARDWARE", "موديولات وشاشات", "Modules & displays", "Modules et écrans", "Módulos y pantallas", "Module & Displays", "Modüller ve ekranlar", "monitor", "lcd-16x2"),
  ("components", "HARDWARE", "مكونات إلكترونية", "Components", "Composants", "Componentes", "Bauteile", "Bileşenler", "cable", "led-kit"),
  ("motors-robotics", "HARDWARE", "موتورات وروبوتات", "Motors & robotics", "Moteurs et robotique", "Motores y robótica", "Motoren & Robotik", "Motorlar ve robotik", "bot", "robot-arm-car"),
  ("tools-power", "HARDWARE", "أدوات لحام وقياس", "Tools & soldering", "Outils et soudure", "Herramientas y soldadura", "Werkzeug & Löten", "Aletler ve lehim", "wrench", "soldering-iron"),
  ("kits", "HARDWARE", "عُدد المشاريع", "Project kits", "Kits de projets", "Kits de proyectos", "Projekt-Kits", "Proje kitleri", "box", "starter-kit"),
  ("laptops", "STUDY", "لابتوبات", "Laptops", "Ordinateurs portables", "Portátiles", "Laptops", "Dizüstü bilgisayarlar", "laptop", "laptop-i5"),
  ("laptop-accessories", "STUDY", "إكسسوارات اللابتوب", "Laptop accessories", "Accessoires PC", "Accesorios de portátil", "Laptop-Zubehör", "Laptop aksesuarları", "mouse", "mech-keyboard"),
  ("mobile-accessories", "STUDY", "إكسسوارات الموبايل", "Phone accessories", "Accessoires téléphone", "Accesorios de móvil", "Handyzubehör", "Telefon aksesuarları", "smartphone", "braided-cable"),
  ("study-tools", "STUDY", "أدوات المذاكرة", "Study tools", "Fournitures", "Material de estudio", "Lernmaterial", "Ders araçları", "pen", "drawing-set"),
  ("bags", "STYLE", "شنط", "Bags", "Sacs", "Bolsos", "Taschen", "Çantalar", "backpack", "canvas-backpack"),
  ("watches", "STYLE", "ساعات", "Watches", "Montres", "Relojes", "Uhren", "Saatler", "watch", "analog-watch"),
  ("eyewear", "STYLE", "نضارات", "Eyewear", "Lunettes", "Gafas", "Brillen", "Gözlükler", "glasses", "sunglasses"),
  ("fragrances", "STYLE", "برفانات", "Fragrances", "Parfums", "Perfumes", "Düfte", "Parfümler", "sparkles", "perfume"),
  ("accessories", "STYLE", "إكسسوارات", "Accessories", "Accessoires", "Accesorios", "Accessoires", "Aksesuarlar", "gem", "wallet"),
]
cats = [{"slug": s, "group": g, "name": ar, "names": {"ar": ar, "en": en, "fr": fr, "es": es, "de": de, "tr": tr}, "icon": icon, "image": f"/img/photos/{img}.webp", "sortOrder": i}
        for i, (s, g, ar, en, fr, es, de, tr, icon, img) in enumerate(C)]

slugs = {c["slug"] for c in cats}
assert all(p["category"] in slugs for p in P)
assert len({p["slug"] for p in P}) == len(P)
json.dump(P, open("prisma/seed-data/products.json", "w"), ensure_ascii=False, indent=1)
json.dump(cats, open("prisma/seed-data/categories.json", "w"), ensure_ascii=False, indent=1)
print(len(P), "products,", len(cats), "categories")
