// Reads the hiring pages in SOURCES, keeps the Baton Rouge area jobs that fit a
// category, and saves them to data/found-jobs.json. Run it with:
//
//   npm run find-jobs
//
// Each run replaces the last list, so jobs that were taken down drop off. If a
// site does not answer, its jobs from the last run stay. Jobs already in
// data/jobs.ts are skipped.
//
// Not covered, because they block scripts or limit them: Indeed, ZipRecruiter,
// LinkedIn, Glassdoor, Snagajob, Waffle House, Domino's and sites that run on
// Workday or Paycom (River Center, Main Event, Topgolf, Sky Zone, Cinemark, LSU,
// InTown Suites, Another Broken Egg). Many small restaurants only have a form to
// fill in, with no list of jobs. Add jobs from those by hand.

import { readFile, writeFile } from "node:fs/promises"

import { categories, pickedJobs } from "../data/jobs.ts"

const OUT = new URL("../data/found-jobs.json", import.meta.url)

const FOOD = "Food Service"
const BEAUTY = "Beauty / Nail Tech"
const TECH = "Tech"
const HOTEL = "Hotels & Casinos"

/* ---------- Sources ---------- */

// Add a place here if its hiring system has a reader below. `category` is used
// when the job title alone does not say which category fits. `local` means every
// job there is in the area, even when the ad names no town. `all` keeps every
// job there, even ones in NOT_WANTED, and `trim` is cut out of the job titles.
// `vague` is for sites that give today and full-time as the date and type of every
// job.
const IN_BATON_ROUGE = "jobs?filter%5Bcity%5D%5B0%5D=Baton%20Rouge"
const SOURCES = [
  // Hotels and casinos
  { name: "Renaissance Baton Rouge Hotel", read: adp, id: "e342bfec-9c21-49b8-92b6-29baf540e349", board: "9200673029551_2", category: HOTEL, all: true, local: true, trim: /^renaissance( br| baton rouge)?( hotel)?\s*[-–:]?\s*/i },
  { name: "Watermark Baton Rouge Hotel", read: adp, id: "e342bfec-9c21-49b8-92b6-29baf540e349", board: "9200673030369_2", category: HOTEL, all: true, local: true, trim: /^(the )?watermark( br| baton rouge)?( hotel)?\s*[-–:]?\s*|\s*[-–]?\s*(watermark( br| baton rouge)|the gregory)$/gi },
  { name: "Hilton Baton Rouge Capitol Center", read: fountain, id: "aimbridge", category: HOTEL, all: true, trim: /^hilton baton rouge\s*-\s*/i },
  { name: "Embassy Suites Baton Rouge", read: breezy, id: "blue-sky-hospitality-solutions", category: HOTEL, all: true, trim: /\s*-\s*embassy suites.*$/i },
  { name: "TUMI Hospitality", read: paylocity, id: "a53cf425-04cf-4ab3-9832-d3e30afa330a", category: HOTEL, all: true },
  { name: "Courtyard and Hampton Inn Downtown Baton Rouge", read: prismHr, id: "courtyard-by-marriott-baton-rouge-downtown", category: HOTEL, all: true },
  { name: "Baton Rouge Marriott", read: hireology, id: "batonrougemarriott", category: HOTEL, all: true },
  { name: "Marriott", read: paradox, id: "careers.marriott.com/jobs?keyword=Baton%20Rouge", category: HOTEL, all: true },
  { name: "L'Auberge Casino Hotel Baton Rouge", read: vizi, id: "L-Auberge-Baton-Rouge-Casino-Hotel-4430", category: HOTEL, all: true, local: true },
  { name: "Bally's", read: ballys, category: HOTEL, all: true },
  // Events
  { name: "Tiger Athletic Foundation", read: adp, id: "141c8c63-bf1e-4483-9dc6-181c3c122546" },
  { name: "Playfly Sports", read: greenhouse, id: "playsports" },
  { name: "Leigh & Co.", read: workable, id: "leigh-and-co" },
  { name: "The Claiborne at Baton Rouge", read: hireology, id: "theclaiborneatbatonrouge" },
  { name: "Knock Knock Children's Museum", read: isolved, id: "knockknockmuseum", board: 5064 },
  { name: "BREC", read: governmentJobs, id: "brecla", pages: 3, local: true },
  { name: "Celebration Station", read: ultiPro, id: "my5star.rec.pro.ukg.net/TRA1036TRCK/JobBoard/33465f89-0dd6-49b4-97dd-785be7de8396", category: "Hospitality", all: true },
  // Restaurants and coffee shops
  // HigherMe has T.J. Ribs, Fiery Crab, Walk-On's, CC's, Lit Pizza, Newk's, and
  // hotels too. It lists every company near Baton Rouge, so there is no id.
  { name: "HigherMe", read: higherMe },
  { name: "The Ruby Slipper", read: clearCompany, id: "2955fd77-a4a8-a3d9-5d34-d76f7e1b5749", category: FOOD, all: true, trim: /\s*-\s*we do days!?\s*$/i },
  { name: "Tsunami", read: careerPlug, id: "tsunami-restaurants-llc.careerplug.com", category: FOOD, all: true },
  { name: "Chick-fil-A", read: workstream, id: "c5aad829/chick-fil-a", category: FOOD, all: true },
  { name: "Carrabba's Italian Grill", read: paradox, id: `careers.carrabbas.com/${IN_BATON_ROUGE}`, category: FOOD, all: true },
  { name: "McDonald's", read: paradox, id: "jobs.mchire.com/jobs?location_name=Baton%20Rouge%2C%20LA", category: FOOD, all: true },
  { name: "Sonic Drive-In", read: paradox, id: `careers.sonicdrivein.com/${IN_BATON_ROUGE}`, category: FOOD, all: true },
  { name: "Jimmy John's", read: paradox, id: `careers.jimmyjohns.com/${IN_BATON_ROUGE}`, category: FOOD, all: true },
  { name: "Arby's", read: paradox, id: `careers.arbys.com/${IN_BATON_ROUGE}`, category: FOOD, all: true },
  { name: "Buffalo Wild Wings", read: paradox, id: `careers.buffalowildwings.com/${IN_BATON_ROUGE}`, category: FOOD, all: true },
  { name: "Dunkin'", read: paradox, id: `careers.dunkindonuts.com/${IN_BATON_ROUGE}`, category: FOOD, all: true },
  { name: "Outback Steakhouse", read: paradox, id: `careers.outback.com/${IN_BATON_ROUGE}`, category: FOOD, all: true },
  { name: "KFC", read: appcast, id: "jobs.kfc.com/jobs/", category: FOOD, all: true, trim: /\s*[-|]\s*kfc.*$/i, vague: true },
  { name: "Taco Bell", read: appcast, id: "jobs.tacobell.com/jobs/", category: FOOD, all: true },
  { name: "Pizza Hut", read: appcast, id: "jobs.pizzahut.com/search/", category: FOOD, all: true, keywords: ["", "driver"], vague: true },
  { name: "Chili's", read: appcast, id: "www.chilisjobs.com/job-search-results/", category: FOOD, all: true, trim: /\s*-\s*([\w ]+ )?chili's$/i, vague: true },
  { name: "Cracker Barrel", read: appcast, id: "careers.crackerbarrel.com/jobs/", category: FOOD, all: true },
  { name: "Wendy's", read: wendys, category: FOOD, all: true },
  { name: "Chipotle", read: chipotle, category: FOOD, all: true },
  { name: "Whataburger", read: phenom, id: "careers.whataburger.com/us/en", category: FOOD, all: true, trim: /(,[\w ]*shift)?\s*-\s*unit \d+$/i },
  { name: "Freddy's Frozen Custard & Steakburgers", read: phenom, id: "careers.freddys.com/us/en", category: FOOD, all: true },
  { name: "Dutch Bros Coffee", read: phenom, id: "careers.dutchbros.com/us/en", search: "Denham Springs", category: FOOD, all: true, trim: /^full-time\s+|\s*[-–]\s*[\w ]+, la$/gi },
  { name: "Panera Bread", read: phenom, id: "careers.panerabread.com/global/en", category: FOOD, all: true, trim: /\s*-\s*southern bread$/i },
  { name: "Golden Corral", read: ultiPro, id: "goldencoco.rec.pro.ukg.net/GOL1504GCCN/JobBoard/de081554-2365-452b-a675-0684387d3e0e", category: FOOD, all: true },
  { name: "Mike Anderson's Seafood", read: careerPlug, id: "mike-andersons-seafood.careerplug.com", category: FOOD, all: true },
  { name: "Atomic Burger", read: careerPlug, id: "atomic-burger.r365hire.com", category: FOOD, all: true },
  { name: "Schlittz & Giggles", read: adp, id: "0a1513fc-5943-4ea2-8f65-42047a2cd03b", category: FOOD, all: true },
  { name: "Starbucks", read: starbucks, category: FOOD },
  { name: "Raising Cane's", read: smartRecruiters, id: "RaisingCanes", category: FOOD },
  { name: "PJ's Coffee", read: careerPlug, id: "pjs-coffee-careers.careerplug.com", category: FOOD },
  { name: "French Truck Coffee", read: paylocity, id: "7d4684f5-855e-4c88-9b46-6dd766750706", category: FOOD },
  { name: "City Group Hospitality", read: workstream, id: "f2e31d32/city-pork", category: FOOD },
  { name: "City Group Hospitality (Proverbial)", read: workstream, id: "f2e31d32/proverbial-wine-bistro", category: FOOD },
  { name: "McAlister's Deli", read: workstream, id: "a7fca928/mcalisters-deli", category: FOOD },
  { name: "Compass Group", read: compassGroup },
  { name: "Aramark", read: aramark },
  // Civil engineering
  { name: "Gresham Smith", read: ultiPro, id: "recruiting2.ultipro.com/GRE1051GREH/JobBoard/827abb5a-367c-4531-b7b4-340d8f501459" },
  { name: "McKim & Creed", read: ultiPro, id: "recruiting.ultipro.com/MCK1004MCKI/JobBoard/f29e8f64-6bcd-4988-8fad-851c4970ffe4" },
  { name: "Waggoner", read: pinpoint, id: "trilongroup" },
  { name: "Louisiana Engineering Society", read: engineeringSociety },
  { name: "Gainey's Concrete Products", read: isolved, id: "gaineysconcrete", board: 10339 },
  // Tech
  { name: "IBM", read: ibm, category: TECH },
  { name: "Applied Research Associates", read: ultiPro, id: "recruiting.ultipro.com/APP1010ARAI/JobBoard/07442cec-d18e-4589-ab15-8342edc29af7" },
  { name: "General Informatics", read: clearCompany, id: "b2226414-13a4-e200-2176-24df20af6466" },
  { name: "Sparkhound", read: paylocity, id: "5003b3ba-35ee-4f56-a4d1-baa6e6519636" },
  { name: "365 Labs", read: hireology, id: "365labs" },
  // Insurance
  { name: "LWCC", read: lwcc },
  { name: "HUB International", read: phenom, id: "careers.hubinternational.com/us/en" },
  { name: "Southern Farm Bureau Casualty Insurance", read: ultiPro, id: "recruiting2.ultipro.com/SOU1015SFBCI/JobBoard/25308240-204c-4c57-89bf-9a92df4b9d33" },
  // Beauty
  { name: "European Wax Center", read: workable, id: "europeanwaxcenter", category: BEAUTY },
  { name: "The Woodhouse Day Spa", read: careerPlug, id: "batonrougeneworleansslidellwoodhousespas.careerplug.com", category: BEAUTY },
  { name: "Palm Beach Tan", read: isolved, id: "palmbeachtan", board: 601, category: BEAUTY },
  { name: "Louisiana Dermatology Associates", read: greenhouse, id: "louisianadermatology" },
  { name: "Sephora", read: sephora, category: BEAUTY },
  // Everything
  {
    name: "State of Louisiana",
    read: governmentJobs,
    id: "louisiana",
    keywords: ["engineer", "engineering technician", "information technology", "insurance", "event", "museum", "food service", "cosmetology", "student"],
  },
  { name: "Express Employment Professionals", read: express },
]

/* ---------- Sorting rules ---------- */

const NEARBY =
  /\b(baton rouge|st\.? george|baker|zachary|central|denham springs|prairieville|gonzales|geismar|port allen|walker|brusly|plaquemine|addis|st\.? gabriel|holden|livingston)\b/i

// Checked in order. The first match wins, so a kitchen job in a cafe is Culinary.
const CATEGORY_RULES = [
  [BEAUTY, /esthetic|aesthetic(ian)?|cosmetolog|hair ?styl|barber|\bnail|massage|\bsalon|beauty|\bwax(ing)?\b|\bspa\b|lash|makeup/i],
  ["Culinary", /\bcooks?\b|\bchef|dish ?wash|dish tech|kitchen|\bbaker\b|pastry|\bprep\b|culinary|general utility/i],
  [TECH, /software|developer|\bIT\b|information tech|network (admin|engineer|tech)|systems? (admin|engineer|analyst)|help ?desk|desktop|cyber|data (analyst|engineer|scien|architect)|devops|cloud|programmer|platform engineer|field engineer|database|\bSAP\b|oracle|salesforce/i],
  [FOOD, /barista|bartend|\bserver|waite?r|waitress|busser|food|beverage|cater|concession|dining|restaurant|barback|cashier|\bhost(ess)?\b(?! ?party)|snack bar/i],
  ["Hospitality", /\bevents?\b|banquet|house ?(man|person)|convention|guest (serv|exp|rel)|party|wedding|usher|ticket|premium seating|game ?day|playworker|learning zone|visitor|partnership services|activit(y|ies) (assist|coord|leader|director)|life enrichment/i],
  ["Civil Engineering", /civil|survey|roadway|bridge|transportation (eng|student)|traffic|drainage|water resources|structural|hydraul|geotech|engineer(ing)? (intern|tech)|resident project|construction (inspect|engineer)|utility coordinator|public works/i],
  ["Insurance", /insurance|claims|underwrit|actuar|benefits (account|analyst|marketing)|risk management/i],
]

// In a hotel, anything that is not food or events is hotel work.
const HOTEL_RULES = [
  ["Culinary", /\bcooks?\b|\bchef|dish ?wash|steward|kitchen|\bbaker\b|pastry|\bprep\b|culinary/i],
  [FOOD, /barista|bartend|\bserver|waite?r|waitress|busser|food|beverage|breakfast|dining|restaurant|barback|(?<!cage |bank )cashier|\bhost(ess)?\b|starbucks|banquet captain/i],
  ["Hospitality", /\bevents?\b|banquet|convention|cater|wedding/i],
]

const NOT_A_JOB = /learn more about|talent (community|network)|hotel opportunities/i
const NOT_WANTED =
  /nurs|physician|\bRN\b|\bLPN\b|\bCNA\b|equipment operator|mechanic|truck driver|housekeep|laundry|janitor|custod|front (desk|office)|guest services rep|veterinar/i

const LEADS_OTHERS =
  /senior|\bsr\.?\b|\blead\b|leader|manager|supervisor|director|principal|sous chef|executive|\bVP\b|\bchief|\bhead\b|captain|architect|owner|operator|\b(II|III|IV|V)\b|\b[3-9]\b/i
const STARTER_TITLE = /\bintern(ship)?\b|trainee|apprentice|entry[- ]level|student (worker|intern)/i
const STARTER_TEXT =
  /entry[- ]level|no (prior |previous )?experience (is )?(required|necessary|needed)|experience (is )?(preferred|helpful|a plus|ok),? but not required|(willing to|will|we'll|we will) train\b|training (is )?provided|no [\w ]*experience\? no (worries|problem)|(teach you|provide the training) (everything )?you need/i
const EXPERIENCE_OPTIONAL = /experience[^.]{0,40}\b(preferred|helpful|a plus|desired)\b/i
const EXPERIENCE_NEEDED =
  /\b(two|three|four|five|six|seven|eight|ten|[2-9]|1\d)\s*(\(\d+\)\s*)?(\+|or more|to \w+|-\s*\d+)?\s*years?\b[^.]{0,80}experience|experience[^.]{0,30}\b([2-9]|1\d)\+? years|\b(one|1)\s*(\(\d\)\s*)?\+?\s*year\b[^.]{0,30}experience(?![^.]{0,25}(preferred|a plus|helpful))|must have (at least )?(\d+|six) months|experience (is )?required|(prior|past|proven) experience as/i
// In these, an ad that only prefers experience is open to beginners.
const OPEN_TO_BEGINNERS = [FOOD, BEAUTY, HOTEL, "Culinary", "Hospitality"]

function categorize(title, fallback) {
  const rules = fallback === HOTEL ? HOTEL_RULES : CATEGORY_RULES
  const rule = rules.find(([, pattern]) => pattern.test(title))
  return rule ? rule[0] : fallback
}

function isEntryLevel(title, text, category) {
  if (/\bintern(ship)?\b/i.test(title)) return true
  if (LEADS_OTHERS.test(title)) return false
  if (STARTER_TITLE.test(title)) return true
  if (EXPERIENCE_NEEDED.test(text)) return false
  return STARTER_TEXT.test(text) || (OPEN_TO_BEGINNERS.includes(category) && EXPERIENCE_OPTIONAL.test(text))
}

function jobType(title, hint = "") {
  if (/\bintern(ship)?\b/i.test(title)) return "Internship"
  for (const text of [title, hint]) {
    const full = /full[-_ ]?time|\(FT\)/i.test(text)
    const part = /part[-_ ]?time|\(PT\)/i.test(text)
    if (full !== part) return full ? "Full-Time" : "Part-Time"
  }
  return null
}

/* ---------- Small helpers ---------- */

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const lastRequest = new Map()

/** Tries a second time, because some sites are slow to wake up. */
async function request(url, options) {
  try {
    return await requestOnce(url, options)
  } catch {
    await wait(2_000)
    return requestOnce(url, options)
  }
}

/** One request at a time per site, at least 0.7 seconds apart. */
async function requestOnce(url, { json, headers, ...options } = {}) {
  const { host } = new URL(url)
  const turn = (lastRequest.get(host) ?? Promise.resolve()).then(() => wait(700))
  lastRequest.set(host, turn)
  await turn
  const response = await fetch(url, {
    method: json ? "POST" : "GET",
    body: json && JSON.stringify(json),
    signal: AbortSignal.timeout(15_000),
    headers: {
      accept: "application/json, text/html;q=0.9, */*;q=0.8",
      "user-agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0 Safari/537.36",
      ...(json && { "content-type": "application/json" }),
      ...headers,
    },
    ...options,
  })
  if (!response.ok) throw new Error(`answered ${response.status}`)
  return response
}

const getHtml = async (url, options) =>
  (await (await request(url, options)).text()).replace(/\s+/g, " ")
const getJson = async (url, options) => (await request(url, options)).json()

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", rsquo: "'" }

function decode(text) {
  return text.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (all, hex, dec, name) => {
    if (name) return ENTITIES[name.toLowerCase()] ?? all
    return String.fromCodePoint(hex ? parseInt(hex, 16) : Number(dec))
  })
}

const plain = (html = "") =>
  decode(decode(String(html)).replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim()

const first = (text, pattern) => text.match(pattern)?.[1]

/** The parts of a page that start with each match of the pattern. */
function pieces(html, pattern) {
  const starts = [...html.matchAll(pattern)].map((match) => match.index)
  return starts.map((start, i) => html.slice(start, starts[i + 1]))
}

/** The JSON list that follows a marker inside a page. */
function listAfter(html, marker) {
  const start = html.indexOf("[", html.indexOf(marker))
  let depth = 0
  let quoted = false
  for (let i = start; i < html.length; i++) {
    const char = html[i]
    if (char === "\\") i++
    else if (char === '"') quoted = !quoted
    else if (!quoted && (char === "[" || char === "{")) depth++
    else if (!quoted && (char === "]" || char === "}") && --depth === 0) return JSON.parse(html.slice(start, i + 1))
  }
  throw new Error(`no list after ${marker}`)
}

/** YYYY-MM-DD in Louisiana, or null. Never later than today. */
function day(value) {
  if (!value) return null
  // A time of exactly midnight means the site only knows the day.
  if (/^\d{4}-\d\d-\d\d( |$|T00:00:00(\.0+)?(Z|\+00:?00)?$)/.test(value)) return value.slice(0, 10)
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  // Text like "Dec 21, 2026" has no time, so there is no time zone to move it to.
  if (typeof value === "string" && !/\d:\d/.test(value)) return date.toLocaleDateString("en-CA")
  return date.toLocaleDateString("en-CA", { timeZone: "America/Chicago" })
}

const TODAY = day(Date.now())
const daysAgo = (count) => day(Date.now() - count * 86_400_000)

function money(min, max, unit = "") {
  let [low, high] = [Number(min) || Number(max), Number(max) || Number(min)]
  if (!low) return null
  if (/month/i.test(unit)) [low, high, unit] = [low * 12, high * 12, "year"]
  const per = /hour/i.test(unit) ? "hour" : /year|annual/i.test(unit) ? "year" : null
  const sensible = per === "hour" ? low >= 2 && high <= 150 : low >= 12_000 && high <= 400_000
  return per && sensible && low <= high && high <= low * 4 ? { min: low, max: high, per } : null
}

/** Reads text like "$13.35 Hourly" or "$44,000 – $45,000 a year". */
function moneyFrom(text = "") {
  const amounts = [...text.matchAll(/\$\s?([\d,]+(?:\.\d+)?)/g)].map((m) => Number(m[1].replace(/,/g, "")))
  const [low, high = low] = amounts
  return money(low, high, first(text, /(hour|year|annual|month)/i))
}

/** Pay with no unit. Under $200 it is by the hour. */
const rate = (min, max) => money(min, max, (Number(max) || Number(min)) < 200 ? "hour" : "year")

/** The job details most hiring pages include for search engines. */
function jobPosting(html) {
  for (const [, code] of html.matchAll(/<script[^>]*ld(?:\+|&#x2B;)json[^>]*>(.*?)<\/script>/gs)) {
    if (!code.includes("JobPosting")) continue
    try {
      const data = JSON.parse(code)
      const found = [data, data["@graph"]].flat().find((item) => item?.["@type"] === "JobPosting")
      if (found) return found
    } catch {
      // Some sites write broken JSON. Read the parts we need one by one.
      const part = (name) => first(code, new RegExp(`"${name}"\\s*:\\s*"?([^",}]+)`))
      return {
        datePosted: part("datePosted"),
        employmentType: part("employmentType"),
        description: first(code, /"description"\s*:\s*"(.*?[^\\])"/),
        baseSalary: { value: { minValue: part("minValue"), maxValue: part("maxValue"), unitText: part("unitText") } },
      }
    }
  }
  return null
}

/* ---------- Readers, one per hiring system ---------- */

// Each returns a list of { title, place, url } plus any of: posted, type, pay,
// text, company, entry. Set `complete` when the job page has nothing to add, or
// `readText` when the ad is somewhere else. Set `code` when the link has no good
// number for the job id.

async function adp({ id, board }) {
  const base = "https://workforcenow.adp.com/mascsr/default"
  const list = `${base}/careercenter/public/events/staffing/v1/job-requisitions`
  const query = `cid=${id}${board ? `&ccId=${board}` : ""}&lang=en_US&locale=en_US`
  const jobs = []
  // It gives 20 at a time, whatever we ask for.
  for (let page = 0, total = 1; jobs.length < total && page < 10; page++) {
    const data = await getJson(`${list}?${query}&$top=20&$skip=${page * 20}`)
    if (!data.jobRequisitions?.length) break
    total = data.meta?.totalNumber ?? 0
    jobs.push(...data.jobRequisitions)
  }
  return jobs.map((job) => {
    const pay = job.payGradeRange
    return {
      title: job.requisitionTitle,
      place: JSON.stringify(job.requisitionLocations ?? ""),
      url: `${base}/mdf/recruitment/recruitment.html?cid=${id}${board ? `&ccId=${board}` : ""}&lang=en_US&jobId=${
        job.customFieldGroup?.stringFields?.find((f) => f.nameCode.codeValue === "ExternalJobID")?.stringValue
      }`,
      posted: job.postDate,
      type: job.workLevelCode?.shortName,
      pay: rate(pay?.minimumRate?.amountValue, pay?.maximumRate?.amountValue),
      readText: async () => plain((await getJson(`${list}/${job.itemID}?${query}`)).requisitionDescription),
    }
  })
}

async function breezy({ id }) {
  const jobs = await getJson(`https://${id}.breezy.hr/json`)
  return jobs.map((job) => ({
    title: job.name,
    place: `${job.location?.name}, ${job.location?.state?.name ?? ""}`,
    url: job.url,
    posted: job.published_date,
    type: job.type?.name,
    pay: moneyFrom(job.salary ?? ""),
    code: job.id,
  }))
}

/** The page draws its list from this file. */
async function vizi({ id }) {
  const jobs = await getJson(`https://vizi.vizirecruiter.com/${id}/vizis.json`)
  return Object.values(jobs).map((job) => ({
    title: job.title,
    place: job.location,
    url: job.link,
    posted: job.issueDate,
    type: job.level,
  }))
}

const FOOD_PLACE = /coffee|pizza|taco|ribs|crab|sushi|eatery|seafood|steak|bistreaux|kona ice|grill|cafe|kitchen|restaurant|burger|chicken|bakery/i
const HOTEL_PLACE = /hotel|\binns?\b|suites|hospitality/i

/** Lists the jobs closest to Baton Rouge first, so stop once a page has none nearby. */
async function higherMe() {
  const jobs = []
  for (let page = 1; page <= 8; page++) {
    const { data } = await getJson(
      "https://api.higherme.com/classic/jobs?includes=location,location.brand,location.address&limit=50&filters[lat]=30.446&filters[lng]=-91.18&sort[distance]=asc" +
        `&page=${page}`
    )
    const found = data.map(({ id, attributes: job, relations }) => {
      const shop = relations.location.attributes
      const brand = relations.location.relations?.brand?.attributes?.name ?? shop.nickname
      const hotel = HOTEL_PLACE.test(brand)
      const food = !hotel && FOOD_PLACE.test(brand)
      return {
        title: job.title.replace(/\s*-\s*hotel indigo.*$/i, ""),
        company: (hotel ? shop.nickname.replace(/\s+[|-]\s+/, " ") : brand)
          .replace(/^T J /, "T.J. ")
          .replace(/^CCs /, "CC's ")
          .replace(/^Walk On's/, "Walk-On's"),
        place: `${shop.city.replace(/^baton$/i, "Baton Rouge")}, ${shop.state?.short}`,
        url: `https://app.higherme.com/jobs/${id}`,
        type: [job.full_time && "Full-Time", job.part_time && "Part-Time"].filter(Boolean).join(" "),
        pay: money(job.salary?.min, job.salary?.max, job.salary?.type === "hourly" ? "hour" : "year"),
        text: plain(`${job.summary} ${[job.requirements].flat().join(". ")}`),
        category: hotel ? HOTEL : food ? FOOD : undefined,
        all: hotel || food,
        code: slug(job.title),
        complete: true,
      }
    })
    jobs.push(...found)
    if (!found.some((job) => isNearby(job.place))) break
  }
  return jobs
}

async function fountain({ id }) {
  const base = `https://${id}.fountain.com`
  const html = await getHtml(`${base}/${id}/apply`)
  return [...html.matchAll(/class="app-position-links"[^>]*href="([^"]+)">(.*?)<\/a>/g)].map(([, path, title]) => ({
    title: plain(title),
    place: plain(title),
    url: base + path,
    code: path.split("/").pop(),
    complete: true,
  }))
}

async function prismHr({ id }) {
  const base = `https://${id}.prismhr-hire.com`
  const html = await getHtml(`${base}/`)
  return pieces(html, /<div class="job-container"/g).map((card) => ({
    title: plain(first(card, /<h2>(.*?)<\/h2>/)),
    place: plain(first(card, /class="job-location">(.*?)<\/div>/)),
    url: base + first(card, /href="([^"]+)"/),
  }))
}

/** Many chains use this one. The page holds its list of jobs, 10 at a time. */
async function paradox({ id }) {
  const { origin, host } = new URL(`https://${id}`)
  const jobs = new Map()
  for (let page = 1, total = 1; page <= Math.min(Math.ceil(total / 10), 25); page++) {
    const html = await getHtml(`https://${id}&page_number=${page}`)
    total = Number(first(html, /"totalJob":(\d+)/) ?? 0)
    if (!total) break
    // Some shops post the same job twice, so tell them apart by street number.
    for (const job of listAfter(html, '"jobs":[')) {
      const shop = parseInt(job.locations[0]?.streetAddress) || job.uniqueID
      jobs.set(`${job.title} ${shop}`, job)
    }
  }
  return [...jobs.values()].map((job) => {
    const place = job.locations[0] ?? {}
    const url = new URL(job.originalURL, `${origin}/`)
    return {
      title: job.title,
      place: `${place.city}, ${place.stateAbbr}`,
      url: url.href,
      posted: job.customFields?.find((field) => field.cfKey === "cf_posted_date")?.value,
      company: host === "careers.marriott.com" ? place.locationName : undefined,
      code: slug(job.title),
      complete: url.host !== host,
    }
  })
}

/** KFC, Taco Bell, Pizza Hut and others. It lists the 25 closest jobs. */
async function appcast({ id, keywords = [""] }) {
  const { origin } = new URL(`https://${id}`)
  const jobs = []
  for (const keyword of keywords) {
    const html = await getHtml(`https://${id}?location=Baton%20Rouge%2C%20LA${keyword && `&keyword=${keyword}`}`)
    for (const card of pieces(html, /<li class="[^"]*\bresult-button\b/g)) {
      const path = first(card, /href="([^"]*\/job\/[^"]+)"/)
      const title = plain(first(card, /class="[^"]*\btitle\b[^"]*"[^>]*>(.*?)<\/(?:h3|div|span|a)>/))
      if (!path) continue
      jobs.push({
        title,
        place: path.split("/job/")[1].split("/")[1].replaceAll("-", " "),
        url: new URL(path, origin).href,
        posted: first(card, /Date posted<\/strong><\/div> <div>([\d/]+)/),
        code: slug(title),
      })
    }
  }
  return jobs
}

async function wendys() {
  const base = "https://wendys-careers.com"
  const html = await getHtml(`${base}/job-search/?location=Baton%20Rouge%2C%20LA`)
  return pieces(html, /<article class="result">/g).map((card) => {
    const title = plain(first(card, /<h4>(.*?)<\/h4>/))
    return { title, place: plain(first(card, /<address>(.*?)<\/address>/)), url: base + first(card, /href="([^"]+)"/), code: slug(title) }
  })
}

async function chipotle() {
  const base = "https://jobs.chipotle.com"
  const html = await getHtml(`${base}/search-jobs/Baton%20Rouge%2C%20LA`)
  return pieces(html, /<a href="\/job\//g).map((card) => {
    const title = plain(first(card, /<h2>(.*?)<\/h2>/))
    return { title, place: plain(first(card, /class="job-location">(.*?)<\/span>/)), url: base + first(card, /href="([^"]+)"/), code: slug(title) }
  })
}

async function greenhouse({ id }) {
  const { jobs } = await getJson(`https://boards-api.greenhouse.io/v1/boards/${id}/jobs?content=true`)
  return jobs.map((job) => ({
    title: job.title,
    place: job.location.name,
    url: job.absolute_url,
    posted: job.first_published,
    text: plain(job.content),
    complete: true,
  }))
}

async function workable({ id }) {
  const { jobs } = await getJson(`https://apply.workable.com/api/v1/widget/accounts/${id}?details=true`)
  return jobs.map((job) => ({
    title: job.title,
    place: `${job.city}, ${job.state}`,
    url: `https://apply.workable.com/${id}/j/${job.shortcode}/`,
    posted: job.published_on,
    type: job.employment_type,
    text: plain(job.description),
    complete: true,
  }))
}

async function hireology({ id }) {
  const html = await getHtml(`https://careers.hireology.com/${id}`)
  const field = (card, name) => plain(first(card, new RegExp(`job-card-${name}"[^>]*>(.*?)</(?:span|a)>`)))
  return pieces(html, /<li data-qa-id="job-card"/g).map((card) => ({
    title: field(card, "title"),
    place: field(card, "location"),
    url: first(card, /href="([^"?]+)/),
    type: field(card, "type"),
    pay: moneyFrom(field(card, "pay")),
  }))
}

async function careerPlug({ id }) {
  const base = `https://${id}`
  const html = await getHtml(`${base}/jobs`)
  return pieces(html, /<a aria-label="[^"]*" href="\/jobs\/\d+"/g).map((row) => ({
    title: plain(first(row, /class="name">(.*?)<\/span>/)),
    place: plain(first(row, /Location:<\/span>(.*?)<\/div>/)),
    url: base + first(row, /href="([^"]+)"/),
  }))
}

async function isolved({ id, board }) {
  const { data } = await getJson(`https://${id}.isolvedhire.com/core/jobs/${board}?getParams=%7B%7D`)
  return data.jobs.map((job) => ({
    title: job.title,
    place: `${job.city}, ${job.abbreviation}`,
    url: job.jobUrl,
    posted: job.startDateRef,
    type: job.employmentType,
    pay: money(job.minSalary, job.maxSalary, job.payTypeFrame),
  }))
}

async function paylocity({ id }) {
  const html = await getHtml(`https://recruiting.paylocity.com/recruiting/jobs/All/${id}/x`)
  const data = JSON.parse(first(html, /window\.pageData = (\{.*?\});? ?<\/script>/))
  return data.Jobs.map((job) => ({
    title: job.JobTitle,
    place: `${job.JobLocation?.City ?? job.LocationName}, ${job.JobLocation?.State ?? ""}`,
    url: `https://recruiting.paylocity.com/Recruiting/Jobs/Details/${job.JobId}`,
    posted: job.PublishedDate,
  }))
}

async function workstream({ id }) {
  const html = await getHtml(`https://www.workstream.us/j/${id}`)
  return pieces(html, /<div class="position-card/g).map((card) => ({
    title: plain(first(card, /<a class="no-underline[^>]*>(.*?)<\/a>/)),
    place: plain(first(card, /position-address[^>]*>(.*?)<\/div>/)),
    url: first(card, /href="([^"?]+)/),
    type: plain(first(card, /class="tag[^>]*>(.*?)<\/span>/)),
    pay: moneyFrom(plain(first(card, /rate-of-pay"\/>(.*?)<\/span>/))),
  }))
}

async function smartRecruiters({ id }) {
  const { content } = await getJson(
    `https://api.smartrecruiters.com/v1/companies/${id}/postings?limit=100&q=Baton%20Rouge`
  )
  return content.map((job) => ({
    title: job.name,
    place: `${job.location.city}, ${job.location.region}`,
    url: `https://jobs.smartrecruiters.com/${id}/${job.id}`,
    posted: job.releasedDate,
    type: job.typeOfEmployment?.label,
  }))
}

async function ultiPro({ id }) {
  const board = `https://${id}`
  const { opportunities } = await getJson(`${board}/JobBoardView/LoadSearchResults`, {
    json: {
      opportunitySearch: {
        Top: 250,
        Skip: 0,
        QueryString: "",
        OrderBy: [{ Value: "postedDateDesc", PropertyName: "PostedDate", Ascending: false }],
        Filters: [],
      },
    },
  })
  return opportunities.map((job) => ({
    title: job.Title,
    place: job.Locations.map(({ Address }) => `${Address?.City}, ${Address?.State?.Code}`).join("; "),
    url: `${board}/OpportunityDetail?opportunityId=${job.Id}`,
    posted: job.PostedDate,
    type: job.FullTime ? "Full-Time" : "Part-Time",
    text: plain(job.BriefDescription),
    complete: true,
  }))
}

async function pinpoint({ id }) {
  const { data } = await getJson(`https://${id}.pinpointhq.com/postings.json`)
  return data.map((job) => ({
    title: job.title,
    place: `${job.location?.city ?? ""}, ${job.location?.province ?? ""} ${job.location?.name ?? ""}`,
    url: job.url,
    type: job.employment_type_text,
    pay: money(job.compensation_minimum, job.compensation_maximum, job.compensation_frequency ?? ""),
    text: plain(`${job.description} ${job.skills_knowledge_expertise}`),
  }))
}

async function clearCompany({ id }) {
  const { results } = await getJson(`https://careers-api.clearcompany.com/v1/${id}`)
  return results.map((job) => ({
    title: job.positionTitle,
    place: job.location,
    url: job.applyLink.replace(/\/apply$/, ""),
    posted: job.postedDate,
    text: plain(job.description),
    complete: true,
  }))
}

async function governmentJobs({ id, pages = 1, keywords = [""] }) {
  const jobs = []
  for (const keyword of keywords) {
    for (let page = 1; page <= pages; page++) {
      const html = await getHtml(
        `https://www.governmentjobs.com/careers/home/index?agency=${id}&keyword=${encodeURIComponent(keyword)}&sort=PostingDate&isDescendingSort=true&page=${page}`,
        { headers: { "x-requested-with": "XMLHttpRequest" } }
      )
      // The page repeats the list as a table, so read the list only.
      for (const item of pieces(html, /<li class="list-item"/g)) {
        const [place, detail = ""] = [...item.matchAll(/<li[^>]*>(.*?)<\/li>/g)].map((m) => plain(m[1]))
        jobs.push({
          title: plain(first(item, /item-details-link"[^>]*>(.*?)<\/a>/)),
          place,
          url: `https://www.governmentjobs.com${first(item, /href="([^"]+)"/)}`,
          type: detail,
          pay: moneyFrom(detail),
        })
      }
    }
  }
  return jobs
}

async function starbucks() {
  const jobs = []
  for (let start = 0, count = 1; start < Math.min(count, 60); start += 10) {
    const { data } = await getJson(
      `https://apply.starbucks.com/api/pcsx/search?domain=starbucks.com&query=&location=Baton%20Rouge%2C%20LA&start=${start}&sort_by=timestamp`
    )
    count = data.count
    jobs.push(...data.positions)
  }
  return jobs.map((job) => ({
    title: job.name.replace(/ - Store#.*/i, ""),
    place: job.standardizedLocations.join("; "),
    url: `https://apply.starbucks.com${job.positionUrl}`,
    posted: job.postedTs * 1000,
  }))
}

async function compassGroup() {
  const base = "https://jobs.compassgroupcareers.com"
  const jobs = []
  for (const start of [0, 10, 20, 30]) {
    const html = await getHtml(
      `${base}/United_States/search/?q=&locationsearch=Baton+Rouge&sortColumn=referencedate&sortDirection=desc&startrow=${start}`
    )
    const tiles = pieces(html, /<li class="job-tile/g)
    const value = (tile, name) => plain(first(tile, new RegExp(`section-${name}-value">(.*?)</div>`)))
    jobs.push(
      ...tiles.map((tile) => ({
        title: plain(first(tile, /class="jobTitle-link[^>]*>(.*?)<\/a>/)),
        place: value(tile, "location"),
        url: base + first(tile, /data-url="([^"]+)"/),
        posted: value(tile, "date"),
        type: value(tile, "department"),
      }))
    )
    if (tiles.length < 10) break
  }
  return jobs
}

async function sephora() {
  const base = "https://jobs.sephora.com"
  const html = await getHtml(`${base}/USA/search/?q=baton+rouge`)
  return pieces(html, /<tr class="data-row"/g).map((row) => ({
    title: plain(first(row, /class="jobTitle-link">(.*?)<\/a>/)),
    place: plain(first(row, /class="jobLocation">(.*?)<\/span>/)),
    url: base + first(row, /href="([^"]+)"/),
    posted: plain(first(row, /class="jobDate">(.*?)<\/span>/)),
  }))
}

async function aramark() {
  const base = "https://careers.aramark.com"
  const html = await getHtml(`${base}/search/?location=Baton+Rouge%2C+LA`)
  return pieces(html, /<a class="" href="\/job\//g).map((row) => ({
    title: plain(first(row, /<h3[^>]*>(.*?)<\/h3>/)),
    place: plain(first(row, /class="location[^>]*>(.*?)<\/p>/)),
    url: base + first(row, /href="([^"]+)"/),
  }))
}

async function ballys() {
  const base = "https://careers.ballys.com"
  const html = await getHtml(`${base}/job-search?location=Baton+Rouge`)
  const jobs = listAfter(html, '"hits":')
  return jobs.map((job) => ({
    title: job.title.replace(/^F&B\b/, "Food & Beverage"),
    place: job.display_location,
    url: base + job.jd_url,
    type: job.contract_type,
    company: job.location_name,
  }))
}

async function lwcc() {
  const html = await getHtml("https://www.lwcc.com/about/careers")
  return pieces(html, /<a[^>]*href="https:\/\/jobs\.dayforcehcm\.com\/en-US\/lwcc\/CANDIDATEPORTAL\/jobs\/\d+/g).map((card) => ({
    title: plain(first(card, /<h\d[^>]*>(.*?)<\/h\d>/)),
    place: "Baton Rouge, LA",
    url: first(card, /href="([^"]+)"/),
    text: plain(card.slice(0, 3000)),
    complete: true,
  }))
}

async function engineeringSociety() {
  const html = await getHtml("https://www.les-state.org/job-board/")
  return pieces(html, /<div class="mfn-queryloop-item-wrapper/g).map((item) => ({
    title: plain(first(item, /class="title_link"[^>]*>(.*?)<\/a>/)),
    company: plain(first(item, /<h3 class="title">(.*?)<\/h3>/)),
    place: plain(first(item, /mfn-tag-cloud-text">(.*?)<\/ul>/)),
    url: first(item, /href="([^"]+)"/),
  }))
}

async function ibm() {
  const { hits } = await getJson("https://www-api.ibm.com/search/api/v2", {
    json: {
      appId: "careers",
      scopes: ["careers2"],
      query: { bool: { must: [{ simple_query_string: { query: "baton rouge", fields: ["title", "body", "field_keyword_19"] } }] } },
      size: 60,
      _source: ["title", "url", "field_keyword_18", "field_keyword_19", "dcdate"],
    },
  })
  return hits.hits.map(({ _source: job }) => ({
    title: job.title,
    place: job.field_keyword_19,
    url: job.url,
    posted: job.dcdate,
    entry: /entry level|intern/i.test(job.field_keyword_18),
    complete: true,
  }))
}

async function phenom({ id, search = "Baton Rouge" }) {
  const html = await getHtml(`https://${id}/search-results?keywords=${encodeURIComponent(search)}`)
  const data = JSON.parse(first(html, /phApp\.ddo = (\{.*?\}); phApp/))
  return data.eagerLoadRefineSearch.data.jobs.map((job) => ({
    title: job.title,
    place: [job.cityState, ...(job.multi_location ?? [])].join("; "),
    url: job.applyUrl.replace(/\/apply$/, ""),
    posted: job.postedDate,
    type: job.type,
    text: plain(job.descriptionTeaser),
    complete: true,
  }))
}

async function express() {
  const html = await getHtml("https://www.expresspros.com/us-louisiana-baton-rouge/search-jobs")
  return pieces(html, /<div class="row job--details"/g).map((row) => ({
    title: plain(first(row, /<h3[^>]*>(.*?)<\/h3>/)),
    place: plain(first(row, /class="column lg-6">(.*?)<\/div>/)),
    url: decode(first(row, /href="([^"]+)"/)),
    posted: first(row, /datetime="([^"]+)"/),
    text: plain(first(row, /job--description">(.*?)<\/div>/)),
    complete: true,
  }))
}

/* ---------- Put it together ---------- */

const KEEP_CAPS = /^(LSU|IT|SAP|QA|PE|LA|II|III|IV|AM|PM|HR|HVAC|EVS|OEM|MIT)$/i
const SMALL_WORDS = /^(a|and|at|for|in|of|or|the|to)$/i

function tidyTitle(title) {
  const text = title
    .replace(/\s+/g, " ")
    .replace(/^baton rouge\s*-?\s+/i, "")
    .replace(/dish washer/i, "Dishwasher")
    .replace(/\s*\((\s*(FT|PT)\s*|[^)]*\b(ful+|part)[- ]time[^)]*)\)/gi, "")
    .replace(/\s*-?\s*\b(full|part)[- ]time(\s*(and|or|&)\s*(full|part)[- ]time)?\s*$/i, "")
    .replace(/\s*[-–]\s*eu\w+ wax center.*$/i, "")
    .replace(/\s*[-–]\s*baton ro\w+(,? la)?\s*$/i, "")
    .trim()
  const shouting = /\b[A-Z]{4,}\b/.test(text) || text === text.toLowerCase()
  if (!shouting) return text
  return text.replace(/[a-z']+/gi, (word, index) => {
    if (KEEP_CAPS.test(word)) return word.toUpperCase()
    if (index > 0 && SMALL_WORDS.test(word)) return word.toLowerCase()
    return word[0].toUpperCase() + word.slice(1).toLowerCase()
  })
}

const CITY = "Baton Rouge, LA"

function town(place) {
  const name = first(place, NEARBY) ?? "Baton Rouge"
  return `${name.toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase())}, LA`
}

const isNearby = (place = "") =>
  /baton rouge/i.test(place) || (/\b(LA|louisiana)\b/i.test(place) && NEARBY.test(place))

/** Long numbers and codes in a link. Two links that share one are the same job. */
function linkCodes(url) {
  // Workstream links also hold a number for the restaurant, so read only the end.
  const workstreamJob = first(url, /workstream\.us\/.*-([\da-f]{8})$/)
  if (workstreamJob) return [workstreamJob]
  return decodeURIComponent(url).match(/[\da-f]{8}-[\da-f-]{27}|\b(?=[A-Z]*\d)[A-Z\d]{10}\b|\d{5,}/g) ?? []
}

const slug = (text) => text.toLowerCase().replace(/&/g, "and").replace(/[^a-z\d]+/g, "-").replace(/^-|-$/g, "")
const sameJobKey = (company, title) => slug(`${company.split(/[\s,(]/)[0]} ${tidyTitle(title)}`).replace(/s$/, "")

const pickedKeys = new Set(pickedJobs.map((job) => sameJobKey(job.company, job.title)))
// Board ids show up in every link of that board, so leave those out.
const boardIds = new Set(SOURCES.flatMap((source) => linkCodes(`${source.id} ${source.board}`)))
const pickedCodes = new Set(
  pickedJobs.flatMap((job) => linkCodes(job.applyUrl)).filter((code) => !boardIds.has(code) && !/^70\d{3}$/.test(code))
)

async function findJobs(source) {
  const listed = (await source.read(source)).filter(
    (job) => job.title && job.url && (source.local || isNearby(job.place))
  )
  for (const job of listed) {
    job.type = jobType(job.title, job.type) ?? job.type
    if (source.trim) job.title = job.title.replace(source.trim, "").trim() || job.title
  }

  const kept = new Map()
  for (const job of listed) {
    const company = job.company || source.name.replace(/ \(.*\)$/, "")
    const category = categorize(job.title, job.category ?? source.category)
    const wanted = job.all || source.all || !NOT_WANTED.test(job.title)
    if (!category || NOT_A_JOB.test(job.title) || !wanted) continue
    if (linkCodes(job.url).some((code) => pickedCodes.has(code))) continue
    if (pickedKeys.has(sameJobKey(company, job.title))) continue
    // A chain often has the same job at many shops. Show it once: the first one
    // listed, or the first in Baton Rouge if there is one.
    const key = sameJobKey(company, job.title)
    const same = kept.get(key)
    const closer = same && town(same.place) !== CITY && town(job.place) === CITY
    if (!same || closer) kept.set(key, { ...job, company, category, openings: (same?.openings ?? 0) + 1 })
    else same.openings++
  }

  const jobs = []
  for (const job of kept.values()) {
    if (job.readText) job.text = await job.readText().catch(() => "")
    else if (!job.complete) {
      const html = await getHtml(job.url).catch(() => "")
      const posting = jobPosting(html)
      const salary = posting?.baseSalary?.value
      job.text ||= plain(posting?.description ?? html.replace(/<(script|style)[^>]*>.*?<\/\1>/gs, " "))
      if (!source.vague) {
        job.posted ||= posting?.datePosted
        job.type ||= [posting?.employmentType].flat().join(" ")
      }
      job.pay ||= moneyFrom(first(job.text, /pay range:?\s*(\$[\d.,]+ per \w+(?: to \$[\d.,]+ per \w+)?)/i))
      job.pay ||= salary && money(salary.minValue ?? salary.value, salary.maxValue ?? salary.value, salary.unitText)
    }
    const posted = day(job.posted)
    const title = tidyTitle(job.title)
    const more = job.openings - 1
    jobs.push({
      id: `found-${slug(job.company)}-${slug(job.code ?? linkCodes(job.url).at(-1) ?? title)}`,
      title,
      company: job.company,
      location: town(job.place),
      remote: false,
      pay: job.pay ?? null,
      postedAt: posted && posted <= TODAY ? posted : null,
      category: job.category,
      type: jobType(job.title, job.type),
      cptEligible: false,
      entryLevel: job.entry ?? isEntryLevel(title, job.text ?? "", job.category),
      skills: [],
      description:
        `Found on the ${source.name.replace(/ \(.*\)$/, "")} job page.` +
        (more > 0 ? ` The company has ${more} more ${more === 1 ? "opening" : "openings"} like this nearby.` : "") +
        " Open the full ad to read about the work.",
      requirements: [],
      applyUrl: job.url,
      source: source.name,
    })
  }
  return { listed: listed.length, jobs }
}

const last = await readFile(OUT, "utf8").then(JSON.parse, () => ({ jobs: [] }))
const failed = []
const found = await Promise.all(
  SOURCES.map(async (source) => {
    try {
      const { listed, jobs } = await findJobs(source)
      console.log(`${String(jobs.length).padStart(3)} new of ${listed} nearby  ${source.name}`)
      return jobs
    } catch (error) {
      failed.push(`${source.name}: ${error.cause?.code ?? error.message}`)
      return last.jobs.filter((job) => job.source === source.name)
    }
  })
)

// Old ads are often filled. A missing date is fine: the site says so.
const cutoff = daysAgo(365)
const unique = new Map()
for (const job of found.flat()) {
  if (job.postedAt && job.postedAt < cutoff) continue
  if (!unique.has(job.id)) unique.set(job.id, job)
}
const jobs = [...unique.values()].sort(
  (a, b) =>
    categories.indexOf(a.category) - categories.indexOf(b.category) ||
    Number(b.entryLevel) - Number(a.entryLevel) ||
    (b.postedAt ?? "").localeCompare(a.postedAt ?? "")
)

await writeFile(OUT, `${JSON.stringify({ checkedAt: TODAY, jobs }, null, 2)}\n`)
console.log(`\nSaved ${jobs.length} jobs, ${jobs.filter((job) => job.entryLevel).length} entry-level.`)
if (failed.length) console.log(`No answer, kept the last list:\n  ${failed.join("\n  ")}`)
