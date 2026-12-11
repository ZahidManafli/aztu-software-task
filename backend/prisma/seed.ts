import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const BOOKS: { title: string; author: string; description: string; coverUrl?: string }[] = [
  // Azərbaycan ədəbiyyatı
  { title: 'Kitabi-Dədə Qorqud', author: 'Xalq dastanı', description: 'Oğuz türklərinin qəhrəmanlıq, mərdlik və ailə dəyərlərindən bəhs edən, dastançı Dədə Qorqudun dilindən nəql olunan on iki boydan ibarət ən qədim yazılı Azərbaycan dastanı.' },
  { title: 'Koroğlu', author: 'Xalq dastanı', description: 'Zalım bəylərə qarşı üsyan edib Çənlibeldə dəlilər dəstəsi quran mərd qəhrəman Koroğlunun ədalət uğrunda mübarizəsindən bəhs edən xalq dastanı.' },
  { title: 'Əsli və Kərəm', author: 'Xalq dastanı', description: 'Fərqli dinlərə mənsub iki gəncin — Kərəm ilə Əslinin — qovuşa bilməyən böyük məhəbbətindən bəhs edən məşhur Azərbaycan məhəbbət dastanı.' },
  { title: 'Leyli və Məcnun', author: 'Nizami Gəncəvi', description: 'Qeys adlı gəncin Leyliyə olan sonsuz sevgisindən dəli olub çöllərə düşməsini təsvir edən, Şərq ədəbiyyatının ən məşhur məhəbbət poemalarından biri.' },
  { title: 'Xosrov və Şirin', author: 'Nizami Gəncəvi', description: 'Sasani şahzadəsi Xosrovla erməni gözəli Şirin arasındakı mürəkkəb eşq macərasını təsvir edən "Xəmsə"nin ikinci poeması.' },
  { title: 'Yeddi gözəl', author: 'Nizami Gəncəvi', description: 'Şah Bəhramın yeddi gündə yeddi fərqli ölkədən gələn gözəldən dinlədiyi hekayələr vasitəsilə həyat hikmətini öyrəndiyi rəngarəng poema.' },
  { title: 'İsgəndərnamə', author: 'Nizami Gəncəvi', description: 'Makedoniyalı İskəndərin fateh və hikmət axtaran filosof-padşah kimi təsvir olunduğu, "Xəmsə"ni tamamlayan epik poema.' },
  { title: 'Sirlər xəzinəsi', author: 'Nizami Gəncəvi', description: 'Ədalət, zülmün pislənməsi və mənəvi kamillik haqqında didaktik hekayələr və öyüdlərdən ibarət fəlsəfi-əxlaqi poema.' },
  { title: 'Divani-Füzuli', author: 'Məhəmməd Füzuli', description: 'Dahi şairin eşq, ayrılıq və insan taleyi mövzularında yazdığı qəzəl, qəsidə və digər lirik şeirlərini bir araya gətirən divan.' },
  { title: 'Leyli və Məcnun (poema)', author: 'Məhəmməd Füzuli', description: 'Füzulinin öz dilində yenidən işlədiyi, Leyli ilə Məcnunun faciəvi məhəbbətini dərin lirizmlə təsvir edən klassik Azərbaycan poeması.' },
  { title: 'Hophopnamə', author: 'Mirzə Ələkbər Sabir', description: 'Cəmiyyətdəki nadanlığı, ədalətsizliyi və geriliyi kəskin satira ilə ifşa edən, Azərbaycan satirik şeirinin zirvəsi sayılan şeirlər toplusu.' },
  { title: 'Ölülər', author: 'Cəlil Məmmədquluzadə', description: 'Nadan və mövhumatçı cəmiyyəti satira ilə ifşa edən, "ölülərin dirilməsi" hiyləsi üzərində qurulan məşhur tənqidi komediya.' },
  { title: 'Poçt qutusu', author: 'Cəlil Məmmədquluzadə', description: 'Kənd sakinlərinin savadsızlığı və yenilikdən qorxusunu kiçik bir poçt qutusu hadisəsi fonunda yumorla göstərən hekayə.' },
  { title: 'Danabaş kəndinin əhvalatları', author: 'Cəlil Məmmədquluzadə', description: 'XX əsr əvvəli Azərbaycan kəndinin geriliyini, bəy-kəndli münasibətlərini və ədalətsizliyi tənqid edən realist povest.' },
  { title: 'Usta Zeynal', author: 'Cəlil Məmmədquluzadə', description: 'Nəfti bulaqlarından varlanan, lakin mənəvi dəyərlərdən uzaqlaşan bir sənətkarın taleyi üzərindən cəmiyyəti tənqid edən hekayə.' },
  { title: 'Vaqif', author: 'Səməd Vurğun', description: 'Şair-vəzir Molla Pənah Vaqifin həyatını və Qarabağ xanlığının taleyini vəsf edən məşhur mənzum dram.' },
  { title: 'Komsomol poeması', author: 'Səməd Vurğun', description: 'Gənc nəslin yeni həyat quruculuğuna həvəsini və romantik ideallarını tərənnüm edən sovet dövrü poeması.' },
  { title: 'İlk kitabım', author: 'Səməd Vurğun', description: 'Şairin gənclik duyğularını, vətənə məhəbbətini və yaradıcılıq yolunun başlanğıcını əks etdirən ilk şeirlər toplusu.' },
  { title: 'Fərhad və Şirin', author: 'Səməd Vurğun', description: 'Zəhmətkeş Fərhadın Şirinə olan sevgisi və dağları yarıb su çəkməsi əfsanəsi üzərində qurulan mənzum dram.' },
  { title: 'Şeyx Sənan', author: 'Hüseyn Cavid', description: 'Müsəlman şeyxinin xristian qıza olan sevgisi fonunda din, məhəbbət və insan azadlığı məsələlərini qaldıran fəlsəfi mənzum dram.' },
  { title: 'İblis', author: 'Hüseyn Cavid', description: 'Birinci Dünya müharibəsi fonunda insan təbiətindəki şər və xeyir mübarizəsini rəmzi obrazlarla göstərən məşhur fəlsəfi faciə.' },
  { title: 'Xəyyam', author: 'Hüseyn Cavid', description: 'Fars şairi və alimi Ömər Xəyyamın həyatı, dünyagörüşü və daxili ziddiyyətləri ətrafında qurulan fəlsəfi dram.' },
  { title: 'Afət', author: 'Hüseyn Cavid', description: 'Qadın azadlığı, mənəvi seçim və faciəvi məhəbbət mövzularını əks etdirən mənzum dram əsəri.' },
  { title: 'Dəli Kür', author: 'İsmayıl Şıxlı', description: 'XIX əsr Azərbaycan kəndinin sosial həyatını, bəy-kəndli münaqişələrini və Qacar obrazının taleyini əks etdirən tarixi roman.' },
  { title: 'Dumanlı Təbriz', author: 'Mehdi Hüseyn', description: 'XX əsrin əvvəllərində Cənubi Azərbaycanda milli azadlıq hərəkatını əks etdirən geniş epik roman.' },
  { title: 'Abşeron', author: 'Mehdi Hüseyn', description: 'Bakı neft mədənlərində fəhlə həyatını, əmək qəhrəmanlığını və sənayeləşmə dövrünü təsvir edən sosial roman.' },
  { title: 'Seçilmiş əsərlər', author: 'Mirzə İbrahimov', description: 'Yazıçının müxtəlif illərdə yazdığı povest və hekayələrindən ibarət, Azərbaycan kənd və şəhər həyatını əks etdirən toplu.' },
  { title: 'Gələcək gün', author: 'Mirzə İbrahimov', description: 'Gənc nəslin xoşbəxt gələcək uğrunda mübarizəsini və sosial dəyişiklikləri əks etdirən roman.' },
  { title: 'Pərvanə', author: 'Mirzə İbrahimov', description: 'Gənc qızın mürəkkəb taleyi və məhəbbəti fonunda cəmiyyətdəki köhnə adət-ənənələrin tənqidini verən povest.' },
  { title: 'Beşmərtəbəli evin altıncı mərtəbəsi', author: 'Anar', description: 'Bakının bir binasının sakinləri timsalında müasir şəhər həyatını, insan münasibətlərini zərif yumorla təsvir edən povest.' },
  { title: 'Ağ liman', author: 'Anar', description: 'Müasir insanın daxili aləmini, sevgi və ayrılıq hisslərini lirik-psixoloji üslubda açan povest.' },
  { title: 'Mən, sən, o və telefon', author: 'Anar', description: 'Gənclərin məhəbbət münasibətlərini müasir şəhər mühiti fonunda yüngül, ironik tərzdə izləyən povest.' },
  { title: 'Gəlin qayası', author: 'İlyas Əfəndiyev', description: 'Bir əfsanəyə əsaslanan, sevgi və sədaqət mövzusunu lirik dramatik üslubda açan pyes.' },
  { title: 'Sən həmişə mənimləsən', author: 'İlyas Əfəndiyev', description: 'Müharibə illərində sədaqət və gözləmə mövzusunu dərin lirizmlə işləyən məşhur dram əsəri.' },
  { title: 'Bizim qəribə taleyimiz', author: 'İlyas Əfəndiyev', description: 'İnsan taleyinin gözlənilməz dönüşlərini və mənəvi seçim anlarını əks etdirən dram.' },
  { title: 'Qantəmir', author: 'Mir Cəlal', description: 'Savadsızlıqdan maarifə doğru yol gedən gənc bir oğlanın böyümə hekayəsini izləyən povest.' },
  { title: 'Bir gəncin manifesti', author: 'Mir Cəlal', description: 'Gənc nəslin yeni həyat və maarifçilik ideyalarına inamını əks etdirən hekayələr toplusu.' },
  { title: 'Şərqin səhəri', author: 'Süleyman Rəhimov', description: 'Sovet dövründə Azərbaycan kəndinin dəyişməsini və kollektivləşmə prosesini geniş planda təsvir edən epik roman.' },
  { title: 'Saçlı', author: 'Süleyman Rəhimov', description: 'Kənd həyatından bir qadının mürəkkəb taleyini və mənəvi mübarizəsini əks etdirən povest.' },
  { title: 'Üç qardaş', author: 'Elçin', description: 'Üç qardaşın fərqli xarakter və taleləri üzərindən ailə dəyərlərini və nəsillər münasibətini araşdıran roman.' },

  // Dünya ədəbiyyatı
  { title: 'Cinayət və cəza', author: 'Fyodor Dostoyevski', description: 'Kasıb tələbə Raskolnikovun "icazəli cinayət" nəzəriyyəsi ilə qoca sələmçini öldürməsindən sonra yaşadığı vicdan əzabını təsvir edən psixoloji roman.', coverUrl: 'https://covers.openlibrary.org/b/id/15183762-L.jpg' },
  { title: 'Qaramazov qardaşları', author: 'Fyodor Dostoyevski', description: 'Qaramazov ailəsinin üç qardaşı timsalında inam, şübhə, azadlıq və əxlaq məsələlərini dərinləşdirən Dostoyevskinin son böyük romanı.' },
  { title: 'Axmaq', author: 'Fyodor Dostoyevski', description: 'Həddindən artıq xeyirxah və sadəlövh knyaz Mışkinin eqoist cəmiyyətdə yaşadığı faciəvi toqquşmaları əks etdirən roman.', coverUrl: 'https://covers.openlibrary.org/b/id/10249475-L.jpg' },
  { title: 'Yeraltı qeydlər', author: 'Fyodor Dostoyevski', description: 'Cəmiyyətdən təcrid olunmuş anonim bir qəhrəmanın öz daxili ziddiyyətlərini etiraf etdiyi fəlsəfi-psixoloji qısa roman.', coverUrl: 'https://covers.openlibrary.org/b/id/6908257-L.jpg' },
  { title: 'Hərb və sülh', author: 'Lev Tolstoy', description: 'Napoleon müharibələri fonunda rus zadəgan ailələrinin taleyini, sevgisini və mənəvi axtarışlarını əks etdirən epik roman.', coverUrl: 'https://covers.openlibrary.org/b/id/12621906-L.jpg' },
  { title: 'Anna Karenina', author: 'Lev Tolstoy', description: 'Evli bir qadının qadağan olunmuş sevgisi və bu sevginin cəmiyyətdə yaratdığı faciəni təsvir edən klassik roman.', coverUrl: 'https://covers.openlibrary.org/b/id/15310602-L.jpg' },
  { title: 'Dirilmə', author: 'Lev Tolstoy', description: 'Zadəgan Nexlyudovun keçmişdə aldatdığı qadının taleyi qarşısında mənəvi oyanış və tövbə yolunu təsvir edən roman.', coverUrl: 'https://covers.openlibrary.org/b/id/15379241-L.jpg' },
  { title: 'Ölü canlar', author: 'Nikolay Qoqol', description: 'Çiçikovun ölmüş, lakin kağız üzərində hələ "canlı" sayılan təhkimli kəndliləri ucuz satın alması ətrafında Rusiya cəmiyyətini satira edən poema-roman.', coverUrl: 'https://covers.openlibrary.org/b/id/7496125-L.jpg' },
  { title: 'Şinel', author: 'Nikolay Qoqol', description: 'Kiçik bir məmurun yeni şinelə olan arzusu və bu arzunun faciəvi aqibəti üzərindən bürokratiyanı tənqid edən məşhur hekayə.', coverUrl: 'https://covers.openlibrary.org/b/id/246442-L.jpg' },
  { title: 'Atalar və övladlar', author: 'İvan Turgenev', description: 'Nəsillər arasındakı dünyagörüşü ziddiyyətini nihilist Bazarov obrazı ilə əks etdirən klassik rus romanı.', coverUrl: 'https://covers.openlibrary.org/b/id/11149397-L.jpg' },
  { title: 'Qərbdə sakitlikdir', author: 'Erix Mariya Remark', description: 'Birinci Dünya müharibəsinin dəhşətlərini gənc alman əsgərlərinin gözü ilə göstərən, müharibə əleyhinə yazılmış ən güclü romanlardan biri.', coverUrl: 'https://covers.openlibrary.org/b/id/15262512-L.jpg' },
  { title: 'Üç yoldaş', author: 'Erix Mariya Remark', description: 'Müharibədən sonrakı Almaniyada üç köhnə döyüşçü dostun dostluğunu və sevgisini təsvir edən roman.', coverUrl: 'https://covers.openlibrary.org/b/id/6569785-L.jpg' },
  { title: 'Qoca və dəniz', author: 'Ernest Heminquey', description: 'Yaşlı balıqçı Santyaqonun nəhəng marlin balığı ilə dənizdə apardığı tükənməz mübarizəsini anladan qısa, lakin dərin fəlsəfi roman.', coverUrl: 'https://covers.openlibrary.org/b/id/463307-L.jpg' },
  { title: 'Əlvida, silah', author: 'Ernest Heminquey', description: 'Birinci Dünya müharibəsində amerikalı zabitin italiyalı tibb bacısına olan sevgisini və müharibənin mənasızlığını əks etdirən roman.', coverUrl: 'https://covers.openlibrary.org/b/id/7226599-L.jpg' },
  { title: 'Zəng kimin üçün çalır', author: 'Ernest Heminquey', description: 'İspaniya vətəndaş müharibəsində döyüşən amerikalı könüllünün son günlərini və məhəbbətini təsvir edən roman.', coverUrl: 'https://covers.openlibrary.org/b/id/2560810-L.jpg' },
  { title: 'Yüz il tənhalıq', author: 'Qabriel Qarsiya Markes', description: 'Buendia ailəsinin yeddi nəslinin tarixini sehrli realizm üslubunda anladan, Latın Amerikası ədəbiyyatının şah əsəri.', coverUrl: 'https://covers.openlibrary.org/b/id/15332241-L.jpg' },
  { title: 'Vəba zamanında sevgi', author: 'Qabriel Qarsiya Markes', description: 'Əlli ildən çox sürən səbirli bir sevginin hekayəsini anladan, sevginin zamana qalib gəlməsindən bəhs edən roman.', coverUrl: 'https://covers.openlibrary.org/b/id/10518348-L.jpg' },
  { title: 'Patriarxın payızı', author: 'Qabriel Qarsiya Markes', description: 'Qeyri-müəyyən Latın Amerikası ölkəsində hakimiyyətdə qalan bir diktatorun tənhalığını və hakimiyyət psixologiyasını təsvir edən roman.', coverUrl: 'https://covers.openlibrary.org/b/id/15114341-L.jpg' },
  { title: 'Kiçik şahzadə', author: 'Antuan de Sent-Ekzüperi', description: 'Başqa planetdən gələn kiçik şahzadənin səyahətləri vasitəsilə sevgi, dostluq və həyatın mənası haqqında dərin fəlsəfi fikirlər verən məşhur nağıl-povest.', coverUrl: 'https://covers.openlibrary.org/b/id/966008-L.jpg' },
  { title: 'Dəyişmə', author: 'Frans Kafka', description: 'Bir səhər nəhəng həşərata çevrildiyini görən Qriqor Zamzanın hekayəsi vasitəsilə yadlaşma və cəmiyyətdən təcrid mövzusunu işləyən qısa roman.', coverUrl: 'https://covers.openlibrary.org/b/id/6889547-L.jpg' },
  { title: 'Məhkəmə', author: 'Frans Kafka', description: 'Heç bir səbəb göstərilmədən günahlandırılan Yozef K.-nın absurd bürokratik sistemlə mübarizəsini təsvir edən roman.', coverUrl: 'https://covers.openlibrary.org/b/id/14910748-L.jpg' },
  { title: 'Qala', author: 'Frans Kafka', description: 'Gizemli bir qalaya daxil olmağa çalışan, lakin bunu bacarmayan bir torpaq ölçücüsünün sonsuz və mənasız mübarizəsini əks etdirən roman.', coverUrl: 'https://covers.openlibrary.org/b/id/15334397-L.jpg' },
  { title: '1984', author: 'Corc Oruell', description: 'Hər addımın "Böyük Qardaş" tərəfindən izləndiyi totalitar bir cəmiyyətdə həqiqət, azadlıq və fərdiyyət uğrunda mübarizəni təsvir edən distopik roman.', coverUrl: 'https://covers.openlibrary.org/b/id/10524365-L.jpg' },
  { title: 'Heyvanlar fermasi', author: 'Corc Oruell', description: 'İnsanları qovub öz fermalarını idarə etməyə başlayan heyvanların hekayəsi vasitəsilə inqilab və hakimiyyətin korlanmasını satira edən alleqorik povest.', coverUrl: 'https://covers.openlibrary.org/b/id/11261770-L.jpg' },
  { title: 'Dünyanın mərkəzinə səyahət', author: 'Jül Vern', description: 'Professor Lidenbrokun yerin dərinliklərinə doğru həyəcanlı və fantastik bir ekspedisiyasını anladan macəra romanı.', coverUrl: 'https://covers.openlibrary.org/b/id/8359565-L.jpg' },
  { title: 'Sehrli dağ', author: 'Tomas Mann', description: 'Alp dağlarındakı bir vərəm sanatoriyasında vaxt, xəstəlik və Avropa ziyalısının mənəvi böhranını araşdıran fəlsəfi roman.', coverUrl: 'https://covers.openlibrary.org/b/id/15010225-L.jpg' },
  { title: 'Budenbroklar', author: 'Tomas Mann', description: 'Alman tacir ailəsi Budenbrokların dörd nəsil ərzində tənəzzülünü izləyən geniş ailə salnaməsi.', coverUrl: 'https://covers.openlibrary.org/b/id/8244437-L.jpg' },
  { title: 'Qürur və qərəz', author: 'Ceyn Ostin', description: 'Elizabet Bennet ilə qürurlu cənab Darsi arasındakı ilkin qərəzlərin sevgiyə çevrilməsini zərif ironiya ilə təsvir edən klassik ingilis romanı.', coverUrl: 'https://covers.openlibrary.org/b/id/14348537-L.jpg' },
  { title: 'İlahi komediya', author: 'Dante Aligyeri', description: 'Şairin Vergilinin bələdçiliyi ilə cəhənnəm, əraf və cənnətdən keçən simvolik səyahətini anladan dünya ədəbiyyatının zirvə əsəri.', coverUrl: 'https://covers.openlibrary.org/b/id/120732-L.jpg' },
  { title: 'Hamlet', author: 'Vilyam Şekspir', description: 'Atasının qatili olan əmisindən intiqam almaq istəyən Danimarka şahzadəsi Hamletin tərəddüd və faciəsini təsvir edən məşhur tragediya.', coverUrl: 'https://covers.openlibrary.org/b/id/8281954-L.jpg' },
  { title: 'Otello', author: 'Vilyam Şekspir', description: 'Qısqanclığın yeritdiyi yalanlar nəticəsində sevdiyi qadını öldürən mavr sərkərdəsi Otellonun faciəsi.', coverUrl: 'https://covers.openlibrary.org/b/id/7165018-L.jpg' },
  { title: 'Romeo və Cülyetta', author: 'Vilyam Şekspir', description: 'İki düşmən ailəyə mənsub gənclərin faciəvi sonla bitən tutqulu məhəbbətini anladan dünyanın ən məşhur sevgi tragediyası.', coverUrl: 'https://covers.openlibrary.org/b/id/8257991-L.jpg' },
  { title: 'Maqbet', author: 'Vilyam Şekspir', description: 'Hakimiyyət hərisliyinin şotland sərkərdəsi Maqbeti cinayətə və süqutə sürüklədiyi qaranlıq tragediya.', coverUrl: 'https://covers.openlibrary.org/b/id/872432-L.jpg' },
  { title: 'Kral Lir', author: 'Vilyam Şekspir', description: 'Taxt-tacını qızları arasında bölüşdürən qoca kralın minnətdarlıq, xəyanət və dəlilik yolu ilə keçdiyi faciə.', coverUrl: 'https://covers.openlibrary.org/b/id/7420452-L.jpg' },
  { title: 'Don Kixot', author: 'Migel de Servantes', description: 'Cəngavərlik romanlarından təsirlənib özünü cəngavər sayan La-Mançalı Don Kixotun gülməli və kədərli macəralarını anladan roman.', coverUrl: 'https://covers.openlibrary.org/b/id/13846974-L.jpg' },
  { title: 'Faust', author: 'İohan Volfqanq Höte', description: 'Bilik və həzz üçün ruhunu şeytan Mefistofelə satan doktor Faustun mənəvi mübarizəsini əks etdirən fəlsəfi dram-poema.', coverUrl: 'https://covers.openlibrary.org/b/id/6499459-L.jpg' },
  { title: 'Zərdüşt belə deyirdi', author: 'Fridrix Nitşe', description: 'Peyğəmbər Zərdüştün dilindən "fövqəlinsan" və "əbədi təkrar" kimi fəlsəfi ideyaları poetik dillə təqdim edən fəlsəfi əsər.', coverUrl: 'https://covers.openlibrary.org/b/id/11161281-L.jpg' },
  { title: 'Səfillər', author: 'Viktor Hüqo', description: 'Keçmiş məhbus Jan Valjanın bağışlanma və xilas yolunu XIX əsr Fransasının sosial ədalətsizliyi fonunda göstərən epik roman.', coverUrl: 'https://covers.openlibrary.org/b/id/12721865-L.jpg' },
  { title: 'Notr-Dam kilsəsi', author: 'Viktor Hüqo', description: 'Kviazimodo, Esmeralda və keşiş Frollo arasındakı faciəvi münasibətləri Notr-Dam kilsəsi fonunda təsvir edən tarixi roman.', coverUrl: 'https://covers.openlibrary.org/b/id/8015311-L.jpg' },
  { title: 'Üç muşketyor', author: 'Aleksandr Düma', description: 'D\'Artanyanın üç muşketyorla — Atos, Portos və Aramislə — dostluğunu və krala sədaqət uğrunda macəralarını anladan əyləncəli tarixi roman.', coverUrl: 'https://covers.openlibrary.org/b/id/15079464-L.jpg' },
  { title: 'Monte-Kristo qrafı', author: 'Aleksandr Düma', description: 'Haqsız yerə həbs olunan Edmon Dantesin zindandan qaçıb Monte-Kristo qrafı kimi geri dönərək intiqam alması hekayəsi.', coverUrl: 'https://covers.openlibrary.org/b/id/8851690-L.jpg' },
  { title: 'Qırmızı və qara', author: 'Stendal', description: 'Kasıb mənşəli, lakin hərisliklə yüksəyə can atan Jülyen Sorelin cəmiyyətdə mövqe qazanmaq uğrunda mübarizəsini təsvir edən psixoloji roman.', coverUrl: 'https://covers.openlibrary.org/b/id/15050012-L.jpg' },
  { title: 'Madam Bovari', author: 'Qustav Flober', description: 'Monoton əyalət həyatından qaçmaq istəyən Emma Bovarinin xəyal və reallıq arasındakı faciəvi toqquşmasını anladan roman.', coverUrl: 'https://covers.openlibrary.org/b/id/12993424-L.jpg' },
  { title: 'Jerminal', author: 'Emil Zolya', description: 'Fransız kömür mədəni fəhlələrinin ağır həyatını və tətil mübarizəsini realist üslubda təsvir edən sosial roman.', coverUrl: 'https://covers.openlibrary.org/b/id/8236935-L.jpg' },
  { title: 'Oliver Tvist', author: 'Çarlz Dikkens', description: 'Yetim Oliverin viktorian dövrü Londonunun yoxsulluq və cinayət dünyasındakı sərgüzəştlərini anladan roman.', coverUrl: 'https://covers.openlibrary.org/b/id/13300802-L.jpg' },
  { title: 'İki şəhərin hekayəsi', author: 'Çarlz Dikkens', description: 'Fransız inqilabı dövründə London və Paris şəhərləri fonunda fədakarlıq və məhəbbəti əks etdirən tarixi roman.', coverUrl: 'https://covers.openlibrary.org/b/id/13301713-L.jpg' },
  { title: 'Böyük gözləntilər', author: 'Çarlz Dikkens', description: 'Yetim Pipin gizli bir xeyriyyəçinin köməyi ilə cəmiyyətdə yüksəlmə və özünü tanıma yolunu izləyən tərbiyə romanı.', coverUrl: 'https://covers.openlibrary.org/b/id/13322313-L.jpg' },
  { title: 'Avtostopçunun qalaktika üzrə səyahət bələdçisi', author: 'Duqlas Adams', description: 'Yer kürəsinin məhv edilməsindən sonra kainatı gəzən Artur Dentin absurd və gülməli kosmik macəralarını anladan elmi-fantastik komediya.', coverUrl: 'https://covers.openlibrary.org/b/id/12986869-L.jpg' },
  { title: 'Fərhrenheyt 451', author: 'Rey Bredberi', description: 'Kitabların yandırıldığı bir gələcək cəmiyyətdə fikir azadlığı və biliyin dəyərini müdafiə edən distopik roman.', coverUrl: 'https://covers.openlibrary.org/b/id/12993656-L.jpg' },
  { title: 'Marsa dair salnamələr', author: 'Rey Bredberi', description: 'İnsanların Marsı kolonlaşdırma cəhdlərini poetik hekayələr silsiləsi şəklində anladan elmi-fantastik əsər.', coverUrl: 'https://covers.openlibrary.org/b/id/9346537-L.jpg' },
  { title: 'Harri Potter və fəlsəfə daşı', author: 'Cоan Rouling', description: 'Yetim Harri Potterin sehrbazlar məktəbi Hoqvortsa düşməsi və öz taleyini kəşf etməyə başlamasından bəhs edən fantastik roman.', coverUrl: 'https://covers.openlibrary.org/b/id/15155833-L.jpg' },
  { title: 'Üzüklərin hökmdarı: Üzüyün yoldaşlığı', author: 'Con R. R. Tolkien', description: 'Hobbit Frodonun qüdrətli Üzüyü məhv etmək üçün çıxdığı təhlükəli səyahətin başlanğıcını anladan epik fantastika romanı.', coverUrl: 'https://covers.openlibrary.org/b/id/14627060-L.jpg' },
  { title: 'Hobbit', author: 'Con R. R. Tolkien', description: 'Sakit həyat sevən hobbit Bilbo Bagginsin əjdaha Smauqun xəzinəsinə doğru gözlənilməz macəraya çıxmasından bəhs edən fantastik povest.', coverUrl: 'https://covers.openlibrary.org/b/id/14627509-L.jpg' },
  { title: 'Siddhartha', author: 'Herman Hesse', description: 'Hind brahmanı Siddharthanın mənəvi həqiqət və daxili sakitlik axtarışında keçdiyi həyat yolunu anladan fəlsəfi roman.', coverUrl: 'https://covers.openlibrary.org/b/id/6562535-L.jpg' },
  { title: 'Çöl qurdu', author: 'Herman Hesse', description: 'Cəmiyyətə uyğunlaşa bilməyən, özündə insan və "çöl qurdu" təbiətini bir yerdə daşıyan Harri Hallerin daxili böhranını təsvir edən roman.', coverUrl: 'https://covers.openlibrary.org/b/id/3221083-L.jpg' },
  { title: 'Muncuq oyunu', author: 'Herman Hesse', description: 'Gələcəkdə elm, incəsənət və fəlsəfəni birləşdirən mücərrəd bir oyun ətrafında qurulan intellektual fəlsəfi roman.', coverUrl: 'https://covers.openlibrary.org/b/id/15010279-L.jpg' },
  { title: 'Yad', author: 'Albert Kamyu', description: 'Həyata biganə münasibəti ilə seçilən Merslonun bir cinayətdən sonra cəmiyyətlə üz-üzə gəlməsini anladan ekzistensialist roman.' },
  { title: 'Taun', author: 'Albert Kamyu', description: 'Taun epidemiyasına yoluxmuş bir şəhərdə insanların həmrəylik və mənasızlıqla mübarizəsini təsvir edən fəlsəfi roman.', coverUrl: 'https://covers.openlibrary.org/b/id/745331-L.jpg' },
  { title: 'Şərq ekspressində cinayət', author: 'Aqata Kristi', description: 'Dedektiv Herkül Puaronun qarlı dağlarda ilişib qalan Şərq ekspressindəki sirli qətli araşdırmasını anladan klassik detektiv roman.', coverUrl: 'https://covers.openlibrary.org/b/id/11100465-L.jpg' },
  { title: 'On balaca zənci balası', author: 'Aqata Kristi', description: 'Adada təcrid olunmuş on nəfərin bir-bir sirli şəkildə öldürülməsini anladan, Aqata Kristinin ən məşhur tapmaca-romanı.', coverUrl: 'https://covers.openlibrary.org/b/id/11172296-L.jpg' },
];

function copyCountFor(index: number): number {
  // 1-4 arası nüsxə sayı, təkrarlanan amma proqnozlaşdırıla bilən paylanma
  return (index % 4) + 1;
}

async function main() {
  if (BOOKS.length !== 100) {
    throw new Error(`Kitab siyahısında 100 deyil, ${BOOKS.length} element var`);
  }

  for (let i = 0; i < BOOKS.length; i++) {
    const { title, author, description, coverUrl } = BOOKS[i];
    const isbn = `AZLIB-${String(i + 1).padStart(3, '0')}`;
    const copies = copyCountFor(i);
    const inventoryNumbers = Array.from({ length: copies }, (_, c) => `INV-${String(i + 1).padStart(3, '0')}-${c + 1}`);

    const book = await prisma.book.upsert({
      where: { isbn },
      update: { description, coverUrl },
      create: { title, author, isbn, description, coverUrl },
    });

    for (const inventoryNumber of inventoryNumbers) {
      await prisma.copy.upsert({
        where: { inventoryNumber },
        update: {},
        create: { inventoryNumber, bookId: book.id },
      });
    }

    console.log(`[${i + 1}/100] ${title} — ${author} (${copies} nüsxə)`);
  }

  // Demo giriş hesabları (təqdimat/demo üçün).
  const librarianPasswordHash = await bcrypt.hash('Kitabxana123', 10);
  await prisma.librarian.upsert({
    where: { email: 'kitabxanaci@kitabxana.az' },
    update: {},
    create: {
      firstName: 'Günel',
      lastName: 'Əliyeva',
      email: 'kitabxanaci@kitabxana.az',
      passwordHash: librarianPasswordHash,
    },
  });
  console.log('Demo kitabxanaçı: kitabxanaci@kitabxana.az / Kitabxana123');

  const memberPasswordHash = await bcrypt.hash('Oxucu123', 10);
  await prisma.member.upsert({
    where: { email: 'oxucu@kitabxana.az' },
    update: {},
    create: {
      firstName: 'Aynur',
      lastName: 'Məmmədova',
      email: 'oxucu@kitabxana.az',
      passwordHash: memberPasswordHash,
    },
  });
  console.log('Demo oxucu: oxucu@kitabxana.az / Oxucu123');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
