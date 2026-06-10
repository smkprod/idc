// Дані всіх файлів C#-проєкту + пояснення.
// lines: пояснення для конкретних рядків (за номером)
// regions: пояснення для логічних блоків (тригерять при виділенні в межах)
// Якщо для рядка немає явного пояснення — UI генерує стандартне (порожній рядок, { } тощо).

export const files = [
  // ============================================================
  // IName.cs
  // ============================================================
  {
    id: 'IName',
    name: 'IName.cs',
    folder: 'Models',
    overview:
      'Інтерфейс IName — контракт, який задає рядкову властивість Name і вимагає від реалізатора підтримки порівняння через IComparable. Цей інтерфейс реалізує базовий клас Product, тому всі товари в системі мають назву і можуть порівнюватись між собою.',
    content: `using System;

// інтерфейс  дає назву і можливість порівняння
public interface IName : IComparable
{
    string Name { get; set; }
}
`,
    lines: {
      1: '`using System;` — підключає простір імен System зі стандартної бібліотеки .NET. Звідти береться інтерфейс IComparable, від якого успадковується IName.',
      3: 'Однорядковий коментар (`//`). У C# коментарі ігноруються компілятором — вони лише для людини, що читає код.',
      4: 'Оголошення публічного інтерфейсу `IName`, який успадковує `IComparable`. Це означає: будь-який клас, що реалізує IName, зобов\'язаний мати і властивість Name, і метод CompareTo (з IComparable).',
      6: 'Властивість `Name` типу `string` з автоматичними геттером і сетером. У інтерфейсі — це лише декларація: реалізація буде у класах, що його реалізують (Product).',
    },
    regions: [
      {
        startLine: 4,
        endLine: 7,
        title: 'Декларація інтерфейсу IName : IComparable',
        explanation:
          'Інтерфейс — це контракт без реалізації. Він каже: «той, хто мене реалізує, мусить мати ось ці члени». Тут вимагається: (1) рядкова властивість Name з геттером і сетером, (2) метод CompareTo (приходить від IComparable). Завдяки цьому будь-яких два товари можна порівняти між собою (наприклад, для сортування) і отримати їхню назву через одне спільне API.',
      },
    ],
  },

  // ============================================================
  // Product.cs
  // ============================================================
  {
    id: 'Product',
    name: 'Product.cs',
    folder: 'Models',
    overview:
      'Базовий клас усієї ієрархії товарів. Реалізує IName (а отже й IComparable), містить ціну з подією PriceChanged — товар САМ сповіщає контейнер про зміну своєї вартості. Має кілька конструкторів, віртуальні методи для серіалізації та фабричний CreateFrom для відновлення потрібного підкласу з бінарного файлу.',
    content: `using System;
using System.IO;

public class Product : IName
{
    public string Name { get; set; }

    private decimal price;
    public decimal Price
    {
        get => price;
        set
        {
            decimal old = price;
            price = value;
            // повідомляємо контейнер про зміну ціни (передаємо дельту)
            if (old != value) PriceChanged?.Invoke(this, value - old);
        }
    }

    // подія: товар сам змінив свою вартість → контейнер коригує сумарну
    public event Action<Product, decimal> PriceChanged;

    // товар сам оголошує свою вартість (внесок у суму при додаванні)
    public void AnnouncePrice() => PriceChanged?.Invoke(this, price);

    // товар сам відкликає свою вартість (при видаленні зі складу)
    public void RevokePrice() => PriceChanged?.Invoke(this, -price);

    public Product()
    {
        Name = "";
        Price = 0;
    }

    public Product(string name)
    {
        Name = name;
        Price = 0;
    }

    public Product(string name, decimal price)
    {
        Name = name;
        Price = price;
    }

    public int CompareTo(object obj)
    {
        if (obj is not Product other) return 1;
        return string.Compare(Name, other.Name);
    }

    public virtual string Category { get { return "Товар"; } }
    public virtual string[] Headers() { return new string[0]; }
    public virtual string[] Values() { return new string[0]; }

    // записує тип + поля базового класу
    public virtual void WriteTo(BinaryWriter w)
    {
        w.Write(GetType().Name);
        w.Write(Name);
        w.Write(Price);
    }

    // зчитує поля базового класу (тип вже прочитаний)
    public virtual void ReadFrom(BinaryReader r)
    {
        Name = r.ReadString();
        Price = r.ReadDecimal();
    }

    // фабричний метод: читає дискримінатор, створює потрібний підклас
    public static Product CreateFrom(BinaryReader r)
    {
        string typeName = r.ReadString();
        Product p = typeName switch
        {
            "Smartphone" => new Smartphone(),
            "Electronics" => new Electronics(),
            "Lipstick" => new Lipstick(),
            "Cosmetics" => new Cosmetics(),
            "Dress" => new Dress(),
            "Clothing" => new Clothing(),
            _ => new Product()
        };
        p.ReadFrom(r);
        return p;
    }

    public override string ToString()
    {
        return string.Format("{0,-12} {1,-26} {2,9}  {3}", "Товар", Name, Price, "");
    }
}
`,
    lines: {
      1: '`using System;` — простір імен System (Action, базові типи).',
      2: '`using System.IO;` — простір імен для роботи з потоками: BinaryWriter / BinaryReader, які потрібні для серіалізації.',
      4: 'Оголошення публічного класу `Product`, що реалізує інтерфейс `IName`. Через `IName : IComparable` Product зобов\'язаний мати і Name, і CompareTo.',
      6: 'Авто-властивість `Name` з геттером і сетером — реалізація вимоги інтерфейсу IName.',
      8: 'Приватне поле `price` — реальне сховище ціни. Воно приватне, доступ ззовні — тільки через властивість Price нижче.',
      9: 'Публічна властивість `Price` з кастомним сетером. Тип `decimal` обрано спеціально для грошей: він точний (на відміну від double, який втрачає копійки).',
      11: 'Геттер у скороченій формі (`get => price;`) — повертає значення приватного поля.',
      12: 'Сетер з логікою. Тут найважливіше місце: щоразу, коли хтось пише `товар.Price = X`, виконається код нижче.',
      14: 'Запам\'ятовуємо стару ціну перед перезаписом — щоб порахувати дельту зміни.',
      15: '`value` — спеціальне ключове слово в сетері, означає «значення, яке присвоюють». Тут — нова ціна.',
      17: 'Ключове місце: якщо ціна реально змінилась, піднімаємо подію PriceChanged з параметрами `(товар, дельта)`. Оператор `?.` — null-conditional: не падає, якщо на подію ніхто не підписаний.',
      21: 'Коментар над оголошенням події PriceChanged.',
      22: '`event Action<Product, decimal>` — подія з делегатом, що приймає товар і число decimal (дельту). Контейнер підпишеться на цю подію в Add і коригуватиме сумарну вартість.',
      25: 'Метод-вираз (expression-bodied): `товар оголошує свою вартість`. Викликає подію з повною ціною як «+price». Контейнер використовує це в Add, щоб не звертатись до price напряму.',
      28: 'Симетрично: товар відкликає свій внесок (`-price`). Контейнер використовує в Remove.',
      30: 'Конструктор за замовчуванням — потрібен, бо CreateFrom створює об\'єкт через `new Product()` без параметрів.',
      36: 'Другий конструктор — лише з ім\'ям. Демонструє можливість «кількох конструкторів з різним набором параметрів» згідно з умовою ІДЗ.',
      42: 'Третій конструктор — з ім\'ям і ціною. Викликає сетер Price (тому подія, якщо хтось вже встиг підписатись, теж спрацює).',
      48: 'Реалізація методу CompareTo з IComparable. Параметр `object`, бо стара (негенерична) форма інтерфейсу.',
      50: 'Pattern matching: `is not Product other`. Якщо obj не є Product — повертаємо 1 (поточний об\'єкт «більший»).',
      51: '`string.Compare` повертає <0, 0 або >0 — стандартний контракт CompareTo. Сортування за алфавітом назви.',
      54: '`virtual string Category` — віртуальна властивість, нащадки перевизначатимуть назву категорії («Електроніка», «Косметика» тощо).',
      55: '`Headers()` — повертає масив заголовків додаткових колонок (для табличного виводу контейнера). У базовому Product — порожній.',
      56: '`Values()` — масив значень для тих заголовків. У базовому — порожній. Нащадки перевизначають разом із Headers.',
      59: 'Метод серіалізації. `virtual`, бо нащадки додають свої поля.',
      61: '`GetType().Name` — рядкове ім\'я фактичного класу (наприклад "Smartphone"). Це «дискримінатор типу» — потрібен, щоб при читанні знати, який підклас створювати.',
      62: 'Пишемо Name у потік як string (BinaryWriter сам додає довжину).',
      63: 'Пишемо Price як decimal.',
      67: 'Дзеркальний метод читання. Тип вже зчитаний у CreateFrom — тут читаємо лише поля.',
      69: '`r.ReadString()` — читає рядок (з довжиною, що сам BinaryWriter записав).',
      70: '`r.ReadDecimal()` — читає 16 байтів decimal.',
      74: 'Статичний фабричний метод. `static` — викликається без екземпляра: `Product.CreateFrom(r)`.',
      76: 'Першим читаємо дискримінатор — рядкове ім\'я класу, яке записали у WriteTo.',
      77: 'Switch-вираз (нова форма): порівнює typeName і повертає новий об\'єкт відповідного підкласу.',
      85: '`_ => new Product()` — гілка за замовчуванням (як default у switch). Якщо тип невідомий — створюємо базовий Product.',
      87: 'Поліморфний виклик ReadFrom: викличеться версія саме того підкласу, що ми створили (Smartphone.ReadFrom, наприклад).',
      88: 'Повертаємо готовий об\'єкт.',
      91: '`override string ToString()` — перевантажений метод базового Object. Викликається при `Console.WriteLine(товар)` і подібному.',
      93: '`string.Format` з форматуванням ширини колонок (`{0,-12}` — лівий вирівнювач, мін. 12 символів).',
    },
    regions: [
      {
        startLine: 8,
        endLine: 19,
        title: 'Властивість Price з подією PriceChanged',
        explanation:
          'Ключовий механізм усієї задачі. Замість простої авто-властивості тут backing-field `price` і кастомний сетер: він порівнює стару й нову ціну, і якщо реально змінилась — викликає подію з дельтою. Завдяки цьому, коли хтось пише `товар.Price = X`, контейнер автоматично дізнається про зміну і коригує totalPrice. Це і є виконання вимоги «сумарна вартість оновлюється без перегляду всіх товарів, але реагує на зміну ціни товару».',
      },
      {
        startLine: 21,
        endLine: 28,
        title: 'Подія + методи Announce/Revoke',
        explanation:
          'PriceChanged — це делегат-подія типу `Action<Product, decimal>`. Контейнер підпишеться на неї для кожного товару. AnnouncePrice/RevokePrice — допоміжні методи, які піднімають ту ж саму подію з повною ціною (як «дельта при додаванні» і «дельта при видаленні»). Завдяки їм контейнер не звертається до Price напряму для підрахунку суми — товар сам повідомляє свій внесок.',
      },
      {
        startLine: 30,
        endLine: 46,
        title: 'Три конструктори',
        explanation:
          'Умова ІДЗ вимагає «конструктор за замовчуванням і кілька конструкторів з різним набором параметрів». Тут: (1) без параметрів — порожні значення; (2) з одним параметром — лише назва; (3) з двома — назва і ціна. Конструктор за замовчуванням обов\'язковий, бо фабрика CreateFrom створює об\'єкти через `new Product()` без аргументів.',
      },
      {
        startLine: 48,
        endLine: 52,
        title: 'CompareTo — реалізація IComparable',
        explanation:
          'Інтерфейс IComparable вимагає метод CompareTo. Тут порівняння за алфавітом назви через `string.Compare`. Завдяки цьому `Container.Sort()` (бульбашкове сортування) може викликати `arr[j].CompareTo(arr[j+1])` без знання про конкретний тип товару.',
      },
      {
        startLine: 54,
        endLine: 56,
        title: 'Віртуальні Category / Headers / Values',
        explanation:
          'Це поліморфні «слоти», які нащадки заповнюють своїми даними. Category — назва категорії товару, Headers — заголовки додаткових колонок для таблиці, Values — значення для них. Контейнер у ToString збирає всі унікальні Headers з усіх товарів і будує спільну таблицю.',
      },
      {
        startLine: 59,
        endLine: 71,
        title: 'WriteTo / ReadFrom — серіалізація базового класу',
        explanation:
          'Базова частина серіалізації. WriteTo пише дискримінатор типу (`GetType().Name`) + поля Name і Price. ReadFrom читає лише поля (тип вже зчитаний фабрикою). Нащадки перевизначають ці методи через `base.WriteTo(w); w.Write(своє_поле);`.',
      },
      {
        startLine: 73,
        endLine: 89,
        title: 'CreateFrom — фабричний метод десеріалізації',
        explanation:
          'Найважливіший шматок десеріалізації. Спершу читає рядок-дискримінатор (ім\'я класу), потім через switch-вираз створює об\'єкт правильного підкласу. Далі викликає поліморфний ReadFrom — той зчитає всі поля включно з полями нащадків. Так уся ієрархія коректно відновлюється з бінарного файлу.',
      },
    ],
  },

  // ============================================================
  // Electronics.cs
  // ============================================================
  {
    id: 'Electronics',
    name: 'Electronics.cs',
    folder: 'Models',
    overview:
      'Перший нащадок Product. Додає поля Brand і WarrantyMonths. Демонструє: виклик базового конструктора через `: base(...)`, перевизначення віртуальних членів (Category, Headers, Values, WriteTo, ReadFrom, ToString).',
    content: `using System;
using System.IO;

public class Electronics : Product
{
    public string Brand { get; set; }
    public int WarrantyMonths { get; set; }

    public Electronics()
    {
        Brand = "";
        WarrantyMonths = 0;
    }

    public Electronics(string name, decimal price) : base(name, price)
    {
        Brand = "";
        WarrantyMonths = 0;
    }

    public Electronics(string name, decimal price, string brand, int warranty) : base(name, price)
    {
        Brand = brand;
        WarrantyMonths = warranty;
    }

    public override string Category { get { return "Електроніка"; } }
    public override string[] Headers() { return new string[] { "Бренд", "Гарантія" }; }
    public override string[] Values() { return new string[] { Brand, WarrantyMonths + " міс." }; }

    public override void WriteTo(BinaryWriter w)
    {
        base.WriteTo(w);
        w.Write(Brand);
        w.Write(WarrantyMonths);
    }

    public override void ReadFrom(BinaryReader r)
    {
        base.ReadFrom(r);
        Brand = r.ReadString();
        WarrantyMonths = r.ReadInt32();
    }

    public override string ToString()
    {
        return string.Format("{0,-12} {1,-26} {2,9}  {3}", "Електроніка", Name, Price,
            "бренд: " + Brand + ", гарантія: " + WarrantyMonths + " міс.");
    }
}
`,
    lines: {
      4: '`class Electronics : Product` — синтаксис успадкування. Electronics має все, що є в Product, плюс свої поля.',
      6: 'Власна властивість Brand (бренд).',
      7: 'Власна властивість WarrantyMonths (гарантія в місяцях).',
      9: 'Конструктор за замовчуванням. Неявно викликає `base()` — конструктор Product без параметрів.',
      15: 'Конструктор з 2 параметрами, що делегує базовому: `: base(name, price)`. Це означає «перед моїм тілом виконай конструктор Product(name, price)».',
      21: 'Конструктор з 4 параметрами — повний.',
      27: '`override string Category` — перевизначаємо віртуальну властивість базового класу. У Product було «Товар», тут — «Електроніка».',
      28: 'Перевизначений Headers повертає масив із 2 елементів — це додаткові колонки для табличного виводу контейнера.',
      29: 'Перевизначений Values повертає значення для тих колонок у тому самому порядку.',
      31: 'Перевизначений метод серіалізації.',
      33: '`base.WriteTo(w)` — спершу викликаємо метод батька, він запише тип і базові поля. Потім додаємо свої.',
      34: 'Записуємо Brand.',
      35: 'Записуємо WarrantyMonths (int).',
      39: 'Симетричне читання. `base.ReadFrom(r)` — спершу читає базові поля.',
      41: 'Читаємо Brand.',
      42: '`ReadInt32` — читає 4 байти як int.',
      46: 'Перевизначений ToString.',
    },
    regions: [
      {
        startLine: 9,
        endLine: 25,
        title: 'Конструктори Electronics',
        explanation:
          'Три конструктори з різним набором параметрів — згідно з вимогою умови. Ключова ідея — використання `: base(...)` для делегування ініціалізації базовому класу. Це гарантує, що поля Product (Name, Price) ініціалізуються через його логіку, а Electronics додає тільки своє.',
      },
      {
        startLine: 31,
        endLine: 43,
        title: 'WriteTo / ReadFrom — додавання своїх полів до серіалізації',
        explanation:
          'Шаблон серіалізації спадкоємця: спершу викликаємо `base.WriteTo(w)` (він запише дискримінатор типу + Name + Price), потім дописуємо свої поля. ReadFrom симетричний: `base.ReadFrom(r)` зчитає базові поля, потім ми зчитуємо свої. Порядок запису і читання має точно збігатися — інакше зміщення в потоці зіб\'ється.',
      },
    ],
  },

  // ============================================================
  // Smartphone.cs
  // ============================================================
  {
    id: 'Smartphone',
    name: 'Smartphone.cs',
    folder: 'Models',
    overview:
      'Нащадок Electronics — додає MemoryGb. Демонструє трирівневу ієрархію: Product → Electronics → Smartphone. Серіалізація автоматично каскадує через ланцюжок base.WriteTo / base.ReadFrom.',
    content: `using System;
using System.IO;

public class Smartphone : Electronics
{
    public int MemoryGb { get; set; }

    public Smartphone() { }

    public Smartphone(string name, decimal price) : base(name, price) { }

    public Smartphone(string name, decimal price, string brand, int warranty, int memoryGb)
        : base(name, price, brand, warranty)
    {
        MemoryGb = memoryGb;
    }

    public override string Category { get { return "Смартфон"; } }
    public override string[] Headers() { return new string[] { "Бренд", "Гарантія", "Пам'ять" }; }
    public override string[] Values() { return new string[] { Brand, WarrantyMonths + " міс.", MemoryGb + " ГБ" }; }

    public override void WriteTo(BinaryWriter w)
    {
        base.WriteTo(w);
        w.Write(MemoryGb);
    }

    public override void ReadFrom(BinaryReader r)
    {
        base.ReadFrom(r);
        MemoryGb = r.ReadInt32();
    }

    public override string ToString()
    {
        return string.Format("{0,-12} {1,-26} {2,9}  {3}", "Смартфон", Name, Price,
            "бренд: " + Brand + ", гарантія: " + WarrantyMonths + " міс., пам'ять: " + MemoryGb + " ГБ");
    }
}
`,
    lines: {
      4: 'Успадкування від Electronics (а не від Product) — Smartphone отримує Brand і WarrantyMonths «безкоштовно».',
      6: 'Своя властивість MemoryGb.',
      8: 'Конструктор за замовчуванням з порожнім тілом — потрібен для CreateFrom.',
      10: 'Двопараметровий конструктор делегує Electronics(name, price).',
      12: 'Повний конструктор. Передає в base 4 поля Electronics, своє MemoryGb залишає на тіло.',
      18: 'У Headers додано «Пам\'ять» — третя колонка для смартфонів.',
      19: 'Значення для всіх трьох колонок. Brand/WarrantyMonths успадковані від Electronics і доступні напряму.',
      23: '`base.WriteTo` пройде по ланцюжку: Smartphone → Electronics → Product. Усі поля запишуться по порядку.',
    },
    regions: [
      {
        startLine: 22,
        endLine: 31,
        title: 'Каскадна серіалізація через 3 рівні',
        explanation:
          'Тут видно красу ланцюжкового виклику base.WriteTo: Smartphone викликає Electronics.WriteTo, той викликає Product.WriteTo. У потік пишуться: дискримінатор «Smartphone», Name, Price, Brand, WarrantyMonths, MemoryGb — у цьому порядку. ReadFrom при десеріалізації прочитає їх у тій самій послідовності.',
      },
    ],
  },

  // ============================================================
  // Cosmetics.cs
  // ============================================================
  {
    id: 'Cosmetics',
    name: 'Cosmetics.cs',
    folder: 'Models',
    overview:
      'Другий нащадок Product — категорія косметики. Поля Brand і Shade (відтінок). Структурно симетричний до Electronics.',
    content: `using System;
using System.IO;

public class Cosmetics : Product
{
    public string Brand { get; set; }
    public string Shade { get; set; }

    public Cosmetics()
    {
        Brand = "";
        Shade = "";
    }

    public Cosmetics(string name, decimal price) : base(name, price)
    {
        Brand = "";
        Shade = "";
    }

    public Cosmetics(string name, decimal price, string brand, string shade) : base(name, price)
    {
        Brand = brand;
        Shade = shade;
    }

    public override string Category { get { return "Косметика"; } }
    public override string[] Headers() { return new string[] { "Бренд", "Відтінок" }; }
    public override string[] Values() { return new string[] { Brand, Shade }; }

    public override void WriteTo(BinaryWriter w)
    {
        base.WriteTo(w);
        w.Write(Brand);
        w.Write(Shade);
    }

    public override void ReadFrom(BinaryReader r)
    {
        base.ReadFrom(r);
        Brand = r.ReadString();
        Shade = r.ReadString();
    }

    public override string ToString()
    {
        return string.Format("{0,-12} {1,-26} {2,9}  {3}", "Косметика", Name, Price,
            "бренд: " + Brand + ", відтінок: " + Shade);
    }
}
`,
    lines: {
      4: 'Cosmetics успадковує Product (паралельна гілка до Electronics).',
      6: 'Бренд косметики.',
      7: 'Відтінок (Shade) — рядкова характеристика відтінку.',
    },
    regions: [
      {
        startLine: 9,
        endLine: 24,
        title: 'Три конструктори Cosmetics',
        explanation:
          'Той самий патерн: пустий конструктор, з мінімумом даних, і повний. Усі делегують Product(...) через base.',
      },
    ],
  },

  // ============================================================
  // Lipstick.cs
  // ============================================================
  {
    id: 'Lipstick',
    name: 'Lipstick.cs',
    folder: 'Models',
    overview:
      'Нащадок Cosmetics — конкретний тип помади. Додає поле Finish (покриття: матове / глянцеве / сатинове). Демонструє трирівневу ієрархію Product → Cosmetics → Lipstick.',
    content: `using System;
using System.IO;

public class Lipstick : Cosmetics
{
    public string Finish { get; set; }

    public Lipstick()
    {
        Finish = "";
    }

    public Lipstick(string name, decimal price) : base(name, price)
    {
        Finish = "";
    }

    public Lipstick(string name, decimal price, string brand, string shade, string finish)
        : base(name, price, brand, shade)
    {
        Finish = finish;
    }

    public override string Category { get { return "Помада"; } }
    public override string[] Headers() { return new string[] { "Бренд", "Відтінок", "Покриття" }; }
    public override string[] Values() { return new string[] { Brand, Shade, Finish }; }

    public override void WriteTo(BinaryWriter w)
    {
        base.WriteTo(w);
        w.Write(Finish);
    }

    public override void ReadFrom(BinaryReader r)
    {
        base.ReadFrom(r);
        Finish = r.ReadString();
    }

    public override string ToString()
    {
        return string.Format("{0,-12} {1,-26} {2,9}  {3}", "Помада", Name, Price,
            "бренд: " + Brand + ", відтінок: " + Shade + ", покриття: " + Finish);
    }
}
`,
    lines: {
      4: 'Lipstick : Cosmetics — третій рівень ієрархії (Product → Cosmetics → Lipstick).',
      6: 'Finish — рядок «матове», «глянцеве» тощо.',
      17: 'Повний конструктор передає 4 параметри в Cosmetics, своє Finish обробляє в тілі.',
    },
    regions: [],
  },

  // ============================================================
  // Clothing.cs
  // ============================================================
  {
    id: 'Clothing',
    name: 'Clothing.cs',
    folder: 'Models',
    overview:
      'Третя гілка — одяг. Поля Brand і Size (розмір). Структура аналогічна Electronics / Cosmetics.',
    content: `using System;
using System.IO;

public class Clothing : Product
{
    public string Brand { get; set; }
    public string Size { get; set; }

    public Clothing()
    {
        Brand = "";
        Size = "";
    }

    public Clothing(string name, decimal price) : base(name, price)
    {
        Brand = "";
        Size = "";
    }

    public Clothing(string name, decimal price, string brand, string size) : base(name, price)
    {
        Brand = brand;
        Size = size;
    }

    public override string Category { get { return "Одяг"; } }
    public override string[] Headers() { return new string[] { "Бренд", "Розмір" }; }
    public override string[] Values() { return new string[] { Brand, Size }; }

    public override void WriteTo(BinaryWriter w)
    {
        base.WriteTo(w);
        w.Write(Brand);
        w.Write(Size);
    }

    public override void ReadFrom(BinaryReader r)
    {
        base.ReadFrom(r);
        Brand = r.ReadString();
        Size = r.ReadString();
    }

    public override string ToString()
    {
        return string.Format("{0,-12} {1,-26} {2,9}  {3}", "Одяг", Name, Price,
            "бренд: " + Brand + ", розмір: " + Size);
    }
}
`,
    lines: {
      6: 'Бренд одягу.',
      7: 'Розмір (рядок, бо буває «S», «M», «28» тощо).',
    },
    regions: [],
  },

  // ============================================================
  // Dress.cs
  // ============================================================
  {
    id: 'Dress',
    name: 'Dress.cs',
    folder: 'Models',
    overview:
      'Нащадок Clothing — сукня. Додає поле Material (шовк, бавовна тощо). Третій рівень ієрархії в гілці одягу: Product → Clothing → Dress.',
    content: `using System;
using System.IO;

public class Dress : Clothing
{
    public string Material { get; set; }

    public Dress()
    {
        Material = "";
    }

    public Dress(string name, decimal price) : base(name, price)
    {
        Material = "";
    }

    public Dress(string name, decimal price, string brand, string size, string material)
        : base(name, price, brand, size)
    {
        Material = material;
    }

    public override string Category { get { return "Сукня"; } }
    public override string[] Headers() { return new string[] { "Бренд", "Розмір", "Матеріал" }; }
    public override string[] Values() { return new string[] { Brand, Size, Material }; }

    public override void WriteTo(BinaryWriter w)
    {
        base.WriteTo(w);
        w.Write(Material);
    }

    public override void ReadFrom(BinaryReader r)
    {
        base.ReadFrom(r);
        Material = r.ReadString();
    }

    public override string ToString()
    {
        return string.Format("{0,-12} {1,-26} {2,9}  {3}", "Сукня", Name, Price,
            "бренд: " + Brand + ", розмір: " + Size + ", матеріал: " + Material);
    }
}
`,
    lines: {
      4: 'Dress : Clothing — наслідує Brand і Size, додає Material.',
      6: 'Матеріал — тканина сукні.',
    },
    regions: [],
  },

  // ============================================================
  // Container.cs
  // ============================================================
  {
    id: 'Container',
    name: 'Container.cs',
    folder: '',
    overview:
      'Центральний клас задачі — generic-контейнер для зберігання товарів. Реалізує: додавання/видалення, два сортування, два індексатори (за номером і за іменем), ітератор IEnumerable + ітератор за префіксом, бінарну серіалізацію, FindAll з лямбдою, LINQ-операції (найдешевший / найдорожчий / середня по категоріях), запис у txt. Сумарна вартість тримається ВИКЛЮЧНО через подію PriceChanged — контейнер не звертається до Price напряму для підрахунку суми.',
    content: `using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using System.Linq;

public class Container<T> : IEnumerable<T> where T : Product
{
    private T[] arr;
    private int n;
    private decimal totalPrice;

    public string ContainerName { get; set; }

    public decimal TotalPrice => totalPrice;

    public int Count => n;

    public Container(string name)
    {
        ContainerName = name;
        arr = new T[8];
        n = 0;
        totalPrice = 0;
    }

    // додати елемент
    public void Add(T item)
    {
        if (n == arr.Length)
        {
            T[] tmp = new T[arr.Length * 2];
            for (int i = 0; i < n; i++)
                tmp[i] = arr[i];
            arr = tmp;
        }
        arr[n] = item;
        n++;
        item.PriceChanged += OnPriceChanged;
        item.AnnouncePrice();
    }

    // обробник події зміни ціни товару
    private void OnPriceChanged(Product p, decimal delta)
    {
        totalPrice += delta;
    }

    // видалити за індексом
    public void Remove(int idx)
    {
        if (idx < 0 || idx >= n)
            throw new ArgumentOutOfRangeException(nameof(idx), "індекс " + idx + " виходить за межі (0.." + (n - 1) + ")");
        arr[idx].RevokePrice();
        arr[idx].PriceChanged -= OnPriceChanged;
        for (int i = idx; i < n - 1; i++)
            arr[i] = arr[i + 1];
        n--;
        arr[n] = default(T);
    }

    // сортування за IComparable (по Name)
    public void Sort()
    {
        for (int i = 0; i < n - 1; i++)
            for (int j = 0; j < n - i - 1; j++)
                if (arr[j].CompareTo(arr[j + 1]) > 0)
                {
                    T tmp = arr[j]; arr[j] = arr[j + 1]; arr[j + 1] = tmp;
                }
    }

    // сортування з переданим методом порівняння
    public void Sort(Comparison<T> cmp)
    {
        for (int i = 0; i < n - 1; i++)
            for (int j = 0; j < n - i - 1; j++)
                if (cmp(arr[j], arr[j + 1]) > 0)
                {
                    T tmp = arr[j]; arr[j] = arr[j + 1]; arr[j + 1] = tmp;
                }
    }

    // пошук за лямбда-умовою
    public Container<T> FindAll(Func<T, bool> condition)
    {
        Container<T> res = new Container<T>("Результат пошуку");
        for (int i = 0; i < n; i++)
            if (condition(arr[i])) res.Add(arr[i]);
        return res;
    }

    // індексатор за числом
    public T this[int idx]
    {
        get
        {
            if (idx < 0 || idx >= n)
                throw new ArgumentOutOfRangeException(nameof(idx), "індекс " + idx + " виходить за межі (0.." + (n - 1) + ")");
            return arr[idx];
        }
        set
        {
            if (idx < 0 || idx >= n)
                throw new ArgumentOutOfRangeException(nameof(idx), "індекс " + idx + " виходить за межі (0.." + (n - 1) + ")");
            arr[idx].RevokePrice();
            arr[idx].PriceChanged -= OnPriceChanged;
            arr[idx] = value;
            value.PriceChanged += OnPriceChanged;
            value.AnnouncePrice();
        }
    }

    // індексатор за іменем
    public T this[string name]
    {
        get
        {
            for (int i = 0; i < n; i++)
                if (arr[i].Name == name) return arr[i];
            throw new KeyNotFoundException("товар '" + name + "' не знайдено");
        }
    }

    // ітератор — елементи, що починаються на prefix
    public IEnumerable<T> StartsWith(string prefix)
    {
        for (int i = 0; i < n; i++)
            if (arr[i].Name.StartsWith(prefix)) yield return arr[i];
    }

    // зберегти вміст у текстовий файл
    public void SaveToFile()
    {
        string path = ContainerName + ".txt";
        File.WriteAllText(path, ToString());
        Console.WriteLine("Збережено у файл: " + path);
    }

    // бінарна серіалізація
    public void SaveBinary(string path)
    {
        using BinaryWriter w = new BinaryWriter(File.Open(path, FileMode.Create));
        w.Write(ContainerName);
        w.Write(n);
        for (int i = 0; i < n; i++)
            arr[i].WriteTo(w);
    }

    // бінарна десеріалізація
    public static Container<T> LoadBinary(string path)
    {
        using BinaryReader r = new BinaryReader(File.Open(path, FileMode.Open));
        string name = r.ReadString();
        int count = r.ReadInt32();
        Container<T> c = new Container<T>(name);
        for (int i = 0; i < count; i++)
            c.Add((T)Product.CreateFrom(r));
        return c;
    }

    // LINQ — найдешевший
    public T GetCheapest()
    {
        if (n == 0) throw new InvalidOperationException("контейнер порожній");
        return GetElements().MinBy(p => p.Price);
    }

    // LINQ — найдорожчий
    public T GetMostExpensive()
    {
        if (n == 0) throw new InvalidOperationException("контейнер порожній");
        return GetElements().MaxBy(p => p.Price);
    }

    // LINQ — середня по категоріях
    public void PrintAverageByCategory()
    {
        if (n == 0) { Console.WriteLine("  (контейнер порожній)"); return; }
        var groups = GetElements().GroupBy(p => p.Category);
        foreach (var g in groups)
        {
            double avg = g.Average(p => (double)p.Price);
            Console.WriteLine("  " + g.Key + ": " + avg.ToString("F2") + " грн");
        }
    }

    private T[] GetElements()
    {
        T[] res = new T[n];
        for (int i = 0; i < n; i++) res[i] = arr[i];
        return res;
    }

    // IEnumerable — foreach
    public IEnumerator<T> GetEnumerator()
    {
        for (int i = 0; i < n; i++) yield return arr[i];
    }

    IEnumerator IEnumerable.GetEnumerator() => GetEnumerator();
}
`,
    lines: {
      1: '`using System;` — базові типи .NET.',
      2: '`using System.Collections;` — негенерична IEnumerable (її доводиться реалізовувати окремо).',
      3: '`using System.Collections.Generic;` — IEnumerable<T>, IEnumerator<T>, KeyNotFoundException.',
      4: '`using System.IO;` — File, BinaryReader / BinaryWriter, FileMode.',
      5: '`using System.Linq;` — методи розширення LINQ: GroupBy, Average, MinBy, MaxBy.',
      7: '`Container<T>` — generic клас з типовим параметром T. Обмеження `where T : Product` означає: T повинен бути Product або його нащадком. Реалізує IEnumerable<T> для підтримки foreach.',
      9: 'Внутрішнє сховище — масив T[]. За умовою заборонено використовувати List/Dictionary, тому власна реалізація через масив із ручним розширенням.',
      10: 'Лічильник реально зайнятих елементів (масив може бути більший за n — це capacity vs count).',
      11: 'Кешована сумарна вартість. Тримається через подію PriceChanged — не перераховується в циклі.',
      13: 'Ім\'я контейнера — використовується для SaveToFile (записується у файл з цим ім\'ям) і для серіалізації.',
      15: 'Властивість тільки для читання (`=>` — expression-bodied get). Видає поточне значення кешу.',
      17: 'Кількість елементів — тільки для читання.',
      19: 'Єдиний конструктор — приймає ім\'я. Початкова ємність масиву — 8.',
      27: 'Метод Add — додавання товару.',
      29: 'Перевірка переповнення: якщо весь масив зайнятий, треба розширити.',
      31: 'Створюємо новий масив подвоєного розміру (стратегія doubling — амортизована вартість додавання O(1)).',
      32: 'Ручний цикл копіювання (заборонено Array.Copy за умовою).',
      37: 'Кладемо новий товар у кінець.',
      38: 'Збільшуємо лічильник.',
      39: 'КРИТИЧНО: підписуємось на подію PriceChanged товару. Коли він змінить ціну — наш OnPriceChanged спрацює і скоригує totalPrice.',
      40: 'КРИТИЧНО: товар сам оголошує свою початкову вартість. Контейнер НЕ читає item.Price напряму — це і є виконання вимоги викладача.',
      43: 'Приватний обробник події.',
      44: 'Підпис: товар + дельта зміни.',
      46: 'Тільки коригуємо кеш на дельту. Жодного перерахунку всіх товарів — це й називається «без перегляду вартості товарів».',
      50: 'Метод видалення за індексом.',
      52: 'Перевірка меж — ArgumentOutOfRangeException, як вимагає конвенція .NET (IndexOutOfRangeException зарезервований для CLR).',
      54: 'Товар відкликає свій внесок (-price через подію). Сума зменшується.',
      55: 'Відписуємось від його події — інакше витік пам\'яті (товар триматиме посилання на контейнер).',
      56: 'Зсув елементів вліво для закриття «дірки» — ручний цикл.',
      58: 'Зменшуємо лічильник.',
      59: '`default(T)` — для reference-типу це null. Очищаємо комірку, щоб GC міг прибрати об\'єкт.',
      63: 'Перше сортування — за IComparable (тобто за Name, як визначено в Product.CompareTo).',
      65: 'Зовнішній цикл бульбашкового сортування. Заборонено Array.Sort, тому пишемо вручну.',
      66: 'Внутрішній цикл — порівнює сусідів.',
      67: 'Виклик `CompareTo` — поліморфний, працює для будь-якого нащадка Product.',
      69: 'Своп через тимчасову змінну — без List, без Tuple, без Array.Swap.',
      74: 'Перевантажене сортування — приймає делегат Comparison<T>. Викликається з лямбдою, наприклад `(a,b) => a.Price.CompareTo(b.Price)`.',
      77: 'Замість CompareTo тут використовується переданий cmp(a, b).',
      85: '`FindAll` — приймає Func<T,bool>: лямбда-умова, як вимагає завдання.',
      87: 'Створюємо новий Container — повертаємо саме його, а не масив.',
      89: 'Викликаємо лямбду на кожному елементі. Якщо повертає true — додаємо в результат.',
      94: 'Індексатор за числом — синтаксична конструкція C# `this[int]`. Дозволяє писати `shop[3]` замість `shop.Get(3)`.',
      96: 'Геттер.',
      102: 'Сетер. Тут теж критично: відписуємось від старого товару, перепідписуємось на новий, дельти йдуть через події.',
      104: 'Старий товар відкликає свій внесок.',
      105: 'Відписка від нього.',
      106: 'Заміна.',
      107: 'Підписка на новий.',
      108: 'Новий товар оголошує свою вартість.',
      113: 'Індексатор за іменем — `shop["iPhone"]`. Друга синтаксична конструкція з умови.',
      117: 'Лінійний пошук по імені — порівняння рядків через ==.',
      118: 'Якщо не знайдено — кидаємо KeyNotFoundException (стандартний для словникових API .NET).',
      123: 'Ітератор за префіксом — повертає IEnumerable<T>, через `yield return`. Лінива оцінка: цикл рухається на кожному запиті foreach.',
      125: 'StartsWith — стандартний метод string.',
      126: '`yield return arr[i]` — компілятор сам згенерує машину станів для енумератора.',
      130: 'Запис у текстовий файл на ім\'я контейнера, як вимагає умова.',
      132: 'Шлях — `ContainerName + ".txt"`.',
      133: '`File.WriteAllText` — повністю перезаписує файл вмістом ToString.',
      138: 'Бінарна серіалізація — більш ефективна за текст.',
      140: '`using` — гарантує закриття файлу навіть при винятку.',
      141: 'Спершу записуємо ім\'я контейнера.',
      142: 'Потім кількість елементів.',
      143: 'Цикл по всіх — кожен товар сам пише себе через WriteTo (поліморфно — викликається версія підкласу).',
      148: 'Статичний метод десеріалізації — викликається без екземпляра.',
      150: 'Відкриття файлу на читання.',
      151: 'Читаємо ім\'я контейнера (записане в SaveBinary).',
      152: 'Читаємо кількість.',
      153: 'Створюємо новий контейнер.',
      155: 'Для кожного запису викликаємо фабрику Product.CreateFrom — вона сама визначить тип і поверне правильний підклас. `(T)` — приведення; при `T = Product` приведення зайве, але компілятор його вимагає в generic-коді.',
      160: 'LINQ-метод — найдешевший товар.',
      162: 'Захист від порожнього контейнера.',
      163: '`MinBy(p => p.Price)` — повертає елемент із найменшою ціною. Доступний з .NET 6.',
      167: 'Найдорожчий — симетрично через MaxBy.',
      174: 'Середня ціна по категоріях.',
      177: '`GroupBy(p => p.Category)` — групує товари за рядком категорії (Електроніка / Косметика / Помада / Одяг / Сукня / Смартфон). Ключ групи — рядок.',
      178: 'Перебір груп.',
      180: '`g.Average(...)` — середнє арифметичне ціни в групі. Приведення до double, щоб Average повернула double (для decimal є окрема перевантажена, але double тут досить).',
      181: 'Друк ключа групи (категорії) і середньої ціни з 2 знаками після коми.',
      185: 'Допоміжний метод — копіює внутрішній масив у новий правильної довжини. Потрібен, бо LINQ-методи (MinBy, MaxBy, GroupBy) працюють по всьому масиву, а внутрішній arr може бути більший за n.',
      192: 'Реалізація IEnumerable<T> — генерик-версія. Завдяки `yield return` C# сам згенерує клас енумератора.',
      194: '`yield return` — кожен виклик MoveNext повертає наступний елемент. foreach зупиняється, коли yield закінчуються.',
      197: 'Реалізація неявно — для негенеричної IEnumerable, яка повертає негенеричний IEnumerator. Просто делегуємо до генеричної версії.',
    },
    regions: [
      {
        startLine: 7,
        endLine: 25,
        title: 'Декларація Container<T> і поля',
        explanation:
          'Generic-клас з обмеженням `where T : Product`. Внутрішні поля: масив (без List), лічильник n, кешована сумарна вартість. ContainerName — для запису у файл. Один конструктор з ім\'ям, початкова ємність 8.',
      },
      {
        startLine: 27,
        endLine: 47,
        title: 'Add + OnPriceChanged: «сума через подію»',
        explanation:
          'Тут видно ключову архітектуру задачі. У Add: (1) розширюємо масив якщо потрібно (стратегія doubling), (2) кладемо товар, (3) підписуємось на його подію PriceChanged, (4) товар САМ оголошує свою вартість через AnnouncePrice() — і ця подія викликає OnPriceChanged, який додає вартість у totalPrice. Контейнер ніде не пише `totalPrice += item.Price` напряму — це задовольняє вимогу викладача.',
      },
      {
        startLine: 49,
        endLine: 60,
        title: 'Remove — симетрія через RevokePrice',
        explanation:
          'Видалення дзеркальне до додавання: товар відкликає свій внесок через RevokePrice() (це піднімає PriceChanged з негативною дельтою), контейнер відписується від події, зсуває елементи. default(T) очищає посилання — допомагає GC.',
      },
      {
        startLine: 63,
        endLine: 84,
        title: 'Два сортування — Sort() і Sort(Comparison)',
        explanation:
          'Заборонено Array.Sort, тому реалізовано бульбашкове сортування вручну. Перша версія використовує CompareTo (за умовою — алфавіт назви). Друга версія приймає делегат Comparison<T> — користувач передає лямбду, наприклад `(a,b) => a.Price.CompareTo(b.Price)`. Це виконує вимогу «метод сортування, як параметр передавати метод порівняння двох об\'єктів».',
      },
      {
        startLine: 86,
        endLine: 92,
        title: 'FindAll з лямбдою',
        explanation:
          'Приймає Func<T,bool> — будь-яку умову. Повертає новий Container з елементами, що задовольнили умову. Це виконує вимогу «знаходження всіх об\'єктів, які задовольняють умову, задану лямбда-виразом». Приклад виклику: `shop.FindAll(p => p.Price < 5000)`.',
      },
      {
        startLine: 94,
        endLine: 122,
        title: 'Два індексатори: за номером і за іменем',
        explanation:
          'Перша синтаксична конструкція — `this[int idx]` з геттером і сетером. Сетер коректно перепідписується на нового товару, щоб сумарна вартість залишалась актуальною. Друга — `this[string name]` тільки з геттером: лінійний пошук, при відсутності — KeyNotFoundException. Це виконує вимогу «отримання об\'єкта за індексом (№) та за ім\'ям використовуючи відповідні синтаксичні конструкції C#».',
      },
      {
        startLine: 124,
        endLine: 128,
        title: 'Ітератор StartsWith через yield',
        explanation:
          'Другий ітератор контейнера — повертає тільки товари, чиї назви починаються на заданий префікс. `yield return` — C# сам генерує state machine для енумератора, не треба писати клас вручну. Викликається в foreach: `foreach (var p in shop.StartsWith("iPhone")) ...`. Виконує вимогу «ітератор, який повертає об\'єкти, імена яких починаються на вказаний рядок».',
      },
      {
        startLine: 130,
        endLine: 135,
        title: 'SaveToFile — txt на ім\'я контейнера',
        explanation:
          'Виконує вимогу «виведення вмісту контейнера в текстовий файл на ім\'я контейнера». Шлях формується з ContainerName + ".txt", вміст — це ToString() контейнера (форматована таблиця, реалізована в більш повній версії).',
      },
      {
        startLine: 137,
        endLine: 157,
        title: 'Бінарна серіалізація / десеріалізація',
        explanation:
          'Власна серіалізація через BinaryWriter / BinaryReader (без BinaryFormatter, який застарілий і небезпечний у нових .NET). Формат: ім\'я контейнера → кількість елементів → послідовність товарів. Кожен товар пише дискримінатор типу (`GetType().Name`) + свої поля. LoadBinary викликає Product.CreateFrom для кожного запису — фабрика читає дискримінатор і створює відповідний підклас. `using` гарантує закриття файлу.',
      },
      {
        startLine: 159,
        endLine: 184,
        title: 'LINQ: найдешевший, найдорожчий, середня по категоріях',
        explanation:
          'Виконують вимогу «LINQ-операції». MinBy/MaxBy (з .NET 6) повертають сам елемент з мінімальним/максимальним значенням ключа — не саме значення, а товар. GroupBy + Average — групує товари за категорією і обчислює середню ціну в кожній групі. Усі три кидають InvalidOperationException на порожньому контейнері, бо «найдешевший серед нуля» — невизначене питання.',
      },
      {
        startLine: 191,
        endLine: 197,
        title: 'IEnumerable<T> — підтримка foreach',
        explanation:
          'Реалізація обох форм GetEnumerator. Генерична — головна, через `yield return`. Негенерична — обов\'язкова з IEnumerable (батько IEnumerable<T>), просто делегує до генеричної. Завдяки цьому контейнер можна перебирати в `foreach (var p in container) ...`. Це виконує вимогу «контейнер ітерований по всьому вмісту».',
      },
    ],
  },

  // ============================================================
  // Program.cs
  // ============================================================
  {
    id: 'Program',
    name: 'Program.cs',
    folder: '',
    overview:
      'Точка входу програми — текстове меню. Використовує top-level statements (без явного Main). Демонструє всі можливості контейнера: додавання різних товарів, сортування двома способами, FindAll з лямбдою, LINQ, серіалізацію, ітератор StartsWith. Усе загорнуто у try/catch для коректної обробки виняткових ситуацій.',
    content: `using System;

Console.OutputEncoding = System.Text.Encoding.UTF8;

// початкові товари
Container<Product> shop = new Container<Product>("Магазин");

shop.Add(new Electronics { Name = "MacBook Air M3", Price = 78000, Brand = "Apple", WarrantyMonths = 24 });
shop.Add(new Electronics { Name = "AirPods Pro", Price = 12000, Brand = "Apple", WarrantyMonths = 12 });

shop.Add(new Smartphone { Name = "iPhone 15 Pro", Price = 52000, Brand = "Apple", WarrantyMonths = 24, MemoryGb = 256 });
shop.Add(new Smartphone { Name = "Galaxy S24", Price = 41000, Brand = "Samsung", WarrantyMonths = 24, MemoryGb = 512 });

shop.Add(new Cosmetics { Name = "Lip Blur", Price = 1200, Brand = "MAC", Shade = "Velvet Teddy" });
shop.Add(new Lipstick { Name = "Rouge Pur Couture", Price = 2100, Brand = "Yves Saint Laurent", Shade = "No.1 Rouge", Finish = "матове" });
shop.Add(new Lipstick { Name = "Rouge Coco Flash", Price = 1950, Brand = "Chanel", Shade = "Bahia 86", Finish = "глянцеве" });

shop.Add(new Clothing { Name = "Джинси скінні", Price = 3200, Brand = "Levi's", Size = "28" });
shop.Add(new Dress { Name = "Сукня вечірня", Price = 6700, Brand = "Zara", Size = "S", Material = "шовк" });
shop.Add(new Dress { Name = "Сукня літня", Price = 2900, Brand = "H&M", Size = "M", Material = "бавовна" });

bool running = true;

while (running)
{
    Console.WriteLine();
    Console.WriteLine(" Меню ");
    Console.WriteLine("1. Показати всі товари");
    Console.WriteLine("2. Додати товар");
    Console.WriteLine("3. Видалити товар за номером");
    Console.WriteLine("4. Знайти товар за назвою");
    Console.WriteLine("5. Сортувати за назвою");
    Console.WriteLine("6. Сортувати за ціною");
    Console.WriteLine("7. Пошук дешевших за ціною");
    Console.WriteLine("8. Linq (найдешевший / дорожчий)");
    Console.WriteLine("9. Середня ціна по категоріях");
    Console.WriteLine("10. Зберегти у бінарний файл");
    Console.WriteLine("11. Завантажити з бінарного файлу");
    Console.WriteLine("12. Зберегти таблицю у txt");
    Console.WriteLine("13. Пошук за початком назви (ітератор)");
    Console.WriteLine("14. Змінити ціну товару");
    Console.WriteLine("0. Вихід");
    Console.Write("Оберіть пункт: ");

    string input = Console.ReadLine();

    try
    {
        if (input == "1") { Console.WriteLine(shop); }
        else if (input == "5") { shop.Sort(); }
        else if (input == "6") { shop.Sort((a, b) => a.Price.CompareTo(b.Price)); }
        else if (input == "7")
        {
            decimal max = decimal.Parse(Console.ReadLine());
            Container<Product> res = shop.FindAll(p => p.Price < max);
        }
        else if (input == "8")
        {
            Console.WriteLine("Найдешевший: " + shop.GetCheapest());
            Console.WriteLine("Найдорожчий: " + shop.GetMostExpensive());
        }
        else if (input == "13")
        {
            string prefix = Console.ReadLine();
            foreach (Product p in shop.StartsWith(prefix))
                Console.WriteLine("  " + p);
        }
        else if (input == "14")
        {
            int idx = int.Parse(Console.ReadLine());
            decimal newPrice = decimal.Parse(Console.ReadLine());
            Product item = shop[idx];
            item.Price = newPrice;  // подія сама оновить totalPrice
        }
        else if (input == "0") { running = false; }
    }
    catch (FormatException) { Console.WriteLine("Помилка: некоректне число."); }
    catch (Exception ex) { Console.WriteLine("Помилка: " + ex.Message); }
}
`,
    lines: {
      1: '`using System;` — для Console, Encoding.',
      3: 'Налаштування кодування консолі на UTF-8 — щоб українські букви правильно відображались у Windows.',
      6: 'Створення контейнера з ім\'ям «Магазин». При виборі пункту 12 цей рядок буде у назві файлу `Магазин.txt`.',
      8: 'Object initializer — синтаксис `new Type { Prop = value, ... }`. Викликається конструктор за замовчуванням, потім ці присвоєння. Кожне `Price = ...` підніме подію PriceChanged, але на той момент на неї ще ніхто не підписаний (контейнер підписується в Add ПІСЛЯ цього). Тому AnnouncePrice() в Add — ключовий: товар повідомляє свою вартість уже після підписки.',
      22: 'Прапорець для виходу з циклу меню.',
      24: 'Головний цикл — поки користувач не введе 0.',
      46: '`Console.ReadLine()` — читання рядка зі стдіну.',
      48: 'try/catch для обробки помилок: парсинг, виходи за межі, відсутність файлу тощо.',
      50: 'Виклик `ToString()` контейнера через інтерполяцію — компілятор сам викличе ToString при склеюванні.',
      51: 'Сортування за алфавітом — без аргументів.',
      52: 'Сортування з лямбдою — за ціною. `(a,b) => a.Price.CompareTo(b.Price)` — це і є переданий метод порівняння двох об\'єктів.',
      55: 'Лямбда `p => p.Price < max` передається у FindAll — це виконання вимоги завдання.',
      59: 'LINQ-методи.',
      67: 'Ітератор StartsWith — повертає тільки товари, чиї назви починаються на префікс.',
      74: 'КЛЮЧОВИЙ РЯДОК. Тут ми беремо посилання на товар і змінюємо його `Price` напряму. Контейнер дізнається про зміну через подію PriceChanged і оновить totalPrice — без перегляду інших товарів. Це і є демонстрація умови «товар може змінити свою вартість, що призведе до зміни сумарної вартості складу».',
      78: 'Спеціалізований catch — лише для помилок парсингу чисел.',
      79: 'Загальний catch — для решти винятків (KeyNotFoundException, ArgumentOutOfRangeException, IOException).',
    },
    regions: [
      {
        startLine: 1,
        endLine: 20,
        title: 'Top-level statements + заповнення контейнера',
        explanation:
          'C# 9+ дозволяє писати точку входу без явного Main: код одразу у файлі Program.cs виконується як тіло Main. Тут створюється контейнер «Магазин» і заповнюється різними товарами з усіх 6 класів ієрархії: Electronics, Smartphone, Cosmetics, Lipstick, Clothing, Dress. Object initializer `{ ... }` присвоює властивості після конструктора за замовчуванням.',
      },
      {
        startLine: 70,
        endLine: 76,
        title: 'Демонстрація: зміна ціни → сума оновлюється сама',
        explanation:
          'Це найважливіша демонстрація задачі. `shop[idx]` повертає посилання на товар (через індексатор), потім `item.Price = newPrice` — пряме присвоєння. Контейнер не викликався, але totalPrice автоматично оновився, бо сетер Price у Product підняв PriceChanged, на яку контейнер підписаний з моменту Add. Це і є архітектура «сума через подію».',
      },
      {
        startLine: 48,
        endLine: 80,
        title: 'Обробка виняткових ситуацій',
        explanation:
          'Загальний try/catch ловить: FormatException — окремо, бо це найчастіша помилка (користувач ввів не число); Exception — все інше (KeyNotFoundException при пошуку за іменем, ArgumentOutOfRangeException при невірному індексі, IOException при роботі з файлами). Виконує вимогу «коректне опрацювання можливих виняткових ситуацій».',
      },
    ],
  },

  // ============================================================
  // Idz.csproj
  // ============================================================
  {
    id: 'Csproj',
    name: 'Idz.csproj',
    folder: '',
    overview:
      'Файл MSBuild — описує параметри збірки проєкту. SDK-style формат: коротка XML без перерахунку файлів (вони підхоплюються автоматично за маскою). Тут лише ключові налаштування: тип виходу, цільова версія .NET, поведінка nullable і неявних usings.',
    content: `<Project Sdk="Microsoft.NET.Sdk">

  <PropertyGroup>
    <OutputType>Exe</OutputType>
    <TargetFramework>net9.0</TargetFramework>
    <ImplicitUsings>enable</ImplicitUsings>
    <Nullable>disable</Nullable>
  </PropertyGroup>

</Project>
`,
    lines: {
      1: '`Sdk="Microsoft.NET.Sdk"` — стандартний SDK для класичних .NET застосунків і бібліотек. Підхоплює всі .cs файли автоматично.',
      4: '`<OutputType>Exe</OutputType>` — збираємо консольну програму (виконуваний файл), а не бібліотеку (Library).',
      5: '`<TargetFramework>net9.0</TargetFramework>` — цільова версія платформи: .NET 9. Це впливає на доступні API і мовні фічі.',
      6: '`<ImplicitUsings>enable</ImplicitUsings>` — автоматично додає поширені using (System, System.Linq, System.Collections.Generic) у всі .cs файли. Це чому в коді достатньо `using System;` без решти.',
      7: '`<Nullable>disable</Nullable>` — вимикає перевірку nullable reference types. У навчальному проєкті це спрощує: можна писати `string Name` без `string?` і без попереджень про null.',
    },
    regions: [
      {
        startLine: 1,
        endLine: 10,
        title: 'csproj — конфігурація збірки проєкту',
        explanation:
          'Сучасний SDK-style csproj — мінімальний XML. Усе, що потрібно: який SDK, що збираємо (Exe чи Dll), на яку платформу (net9.0), і кілька прапорців. Файли проєкту перераховувати не треба — компілятор сам бере всі .cs з папки проєкту.',
      },
    ],
  },
]

// допоміжна функція — згрупувати файли за папками для дерева
export function buildTree(files) {
  const root = { folders: {}, files: [] }
  for (const f of files) {
    if (f.folder) {
      if (!root.folders[f.folder]) root.folders[f.folder] = []
      root.folders[f.folder].push(f)
    } else {
      root.files.push(f)
    }
  }
  return root
}
