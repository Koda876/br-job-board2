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
// LinkedIn, Glassdoor, Snagajob and sites that run on Workday (River Center,
// Main Event, Topgolf, Sky Zone, Cinemark, LSU). Add jobs from those by hand.

import { readFile, writeFile } from "node:fs/promises"

import { categories, pickedJobs } from "../data/jobs.ts"

const OUT = new URL("../data/found-jobs.json", import.meta.url)

const FOOD = "Food Service"
const BEAUTY = "Beauty / Nail Tech"
const TECH = "Tech"

/* ---------- Sources ---------- */

// Add a place here if its hiring system has a reader below. `category` is used
// when the job title alone does not say which category fits. `local` means every
// job there is in the area, even when the ad names no town.
const SOURCES = [
  // Events and hotels
  { name: "Tiger Athletic Foundation", read: adp, id: "141c8c63-bf1e-4483-9dc6-181c3c122546" },
  { name: "Playfly Sports", read: greenhouse, id: "playsports" },
  { name: "Leigh & Co.", read: workable, id: "leigh-and-co" },
  { name: "Baton Rouge Marriott", read: hireology, id: "batonrougemarriott" },
  { name: "The Claiborne at Baton Rouge", read: hireology, id: "theclaiborneatbatonrouge" },
  { name: "Knock Knock Children's Museum", read: isolved, id: "knockknockmuseum", board: 5064 },
  { name: "BREC", read: governmentJobs, id: "brecla", pages: 3, local: true },
  { name: "Bally's", read: ballys },
  // Food
  { name: "Starbucks", read: starbucks, category: FOOD },
  { name: "Raising Cane's", read: smartRecruiters, id: "RaisingCanes", category: FOOD },
  { name: "PJ's Coffee", read: careerPlug, id: "pjs-coffee-careers", category: FOOD },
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
  { name: "HUB International", read: hub },
  { name: "Southern Farm Bureau Casualty Insurance", read: ultiPro, id: "recruiting2.ultipro.com/SOU1015SFBCI/JobBoard/25308240-204c-4c57-89bf-9a92df4b9d33" },
  // Beauty
  { name: "European Wax Center", read: workable, id: "europeanwaxcenter", category: BEAUTY },
  { name: "The Woodhouse Day Spa", read: careerPlug, id: "batonrougeneworleansslidellwoodhousespas", category: BEAUTY },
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
  ["Culinary", /\bcooks?\b|\bchef|dishwash|kitchen|\bbaker\b|pastry|\bprep\b|culinary|general utility/i],
  [TECH, /software|developer|\bIT\b|information tech|network (admin|engineer|tech)|systems? (admin|engineer|analyst)|help ?desk|desktop|cyber|data (analyst|engineer|scien|architect)|devops|cloud|programmer|platform engineer|field engineer|database|\bSAP\b|oracle|salesforce/i],
  [FOOD, /barista|bartend|\bserver|waite?r|waitress|busser|food|beverage|cater|concession|dining|restaurant|barback|cashier|\bhost(ess)?\b(?! ?party)|snack bar/i],
  ["Hospitality", /\bevents?\b|banquet|house ?(man|person)|convention|guest (serv|exp|rel)|party|wedding|usher|ticket|premium seating|game ?day|playworker|learning zone|visitor|partnership services|activit(y|ies) (assist|coord|leader|director)|life enrichment/i],
  ["Civil Engineering", /civil|survey|roadway|bridge|transportation (eng|student)|traffic|drainage|water resources|structural|hydraul|geotech|engineer(ing)? (intern|tech)|resident project|construction (inspect|engineer)|utility coordinator|public works/i],
  ["Insurance", /insurance|claims|underwrit|actuar|benefits (account|analyst|marketing)|risk management/i],
]

const NOT_WANTED =
  /nurs|physician|\bRN\b|\bLPN\b|\bCNA\b|equipment operator|mechanic|truck driver|learn more about|housekeep|laundry|janitor|custod|front (desk|office)|guest services rep|talent (community|network)|veterinar/i

const LEADS_OTHERS =
  /senior|\bsr\.?\b|\blead\b|leader|manager|supervisor|director|principal|sous chef|executive|\bVP\b|\bchief|\bhead\b|captain|architect|\b(II|III|IV|V)\b|\b[3-9]\b/i
const STARTER_TITLE = /\bintern(ship)?\b|trainee|apprentice|entry[- ]level|student (worker|intern)/i
const STARTER_TEXT =
  /entry[- ]level|no (prior |previous )?experience (is )?(required|necessary|needed)|experience (is )?(preferred|helpful|a plus|ok),? but not required|(willing to|will|we'll|we will) train\b|training (is )?provided/i
const EXPERIENCE_OPTIONAL = /experience[^.]{0,40}\b(preferred|helpful|a plus|desired)\b/i
const EXPERIENCE_NEEDED =
  /\b(two|three|four|five|six|seven|eight|ten|[2-9]|1\d)\s*(\(\d+\)\s*)?(\+|or more|to \w+|-\s*\d+)?\s*years?\b[^.]{0,40}experience|experience[^.]{0,30}\b([2-9]|1\d)\+? years|experience (is )?required|(prior|past|proven) experience as/i
// In these, an ad that only prefers experience is open to beginners.
const OPEN_TO_BEGINNERS = [FOOD, BEAUTY, "Culinary", "Hospitality"]

function categorize(title, fallback) {
  const rule = CATEGORY_RULES.find(([, pattern]) => pattern.test(title))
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
    const full = /full[-_ ]?time/i.test(text)
    const part = /part[-_ ]?time/i.test(text)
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
  if (/^\d{4}-\d\d-\d\d( |$)/.test(value)) return value.slice(0, 10)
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
// text, company, entry. Set `complete` when the job page has nothing to add.

async function adp({ id }) {
  const base = "https://workforcenow.adp.com/mascsr/default"
  const data = await getJson(
    `${base}/careercenter/public/events/staffing/v1/job-requisitions?cid=${id}&lang=en_US&locale=en_US&$top=100`
  )
  return data.jobRequisitions.map((job) => ({
    title: job.requisitionTitle,
    place: JSON.stringify(job.requisitionLocations ?? ""),
    url: `${base}/mdf/recruitment/recruitment.html?cid=${id}&lang=en_US&jobId=${
      job.customFieldGroup?.stringFields?.find((f) => f.nameCode.codeValue === "ExternalJobID")?.stringValue
    }`,
    posted: job.postDate,
    type: job.workLevelCode?.shortName,
    complete: true,
  }))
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
  const base = `https://${id}.careerplug.com`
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

async function hub() {
  const html = await getHtml("https://careers.hubinternational.com/us/en/search-results?keywords=Baton%20Rouge")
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

const KEEP_CAPS = /^(LSU|IT|SAP|QA|PE|LA|II|III|IV|AM|PM)$/i
const SMALL_WORDS = /^(a|and|at|for|in|of|or|the|to)$/i

function tidyTitle(title) {
  const text = title
    .replace(/^baton rouge\s*-?\s+/i, "")
    .replace(/\s*\([^)]*\b(ful+|part)[- ]time[^)]*\)/gi, "")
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
const sameJobKey = (company, title) => slug(`${company.split(/[\s,(]/)[0]} ${tidyTitle(title)}`)

const pickedKeys = new Set(pickedJobs.map((job) => sameJobKey(job.company, job.title)))
// Board ids show up in every link of that board, so leave those out.
const boardIds = new Set(SOURCES.flatMap((source) => linkCodes(source.id ?? "")))
const pickedCodes = new Set(
  pickedJobs.flatMap((job) => linkCodes(job.applyUrl)).filter((code) => !boardIds.has(code) && !/^70\d{3}$/.test(code))
)

async function findJobs(source) {
  const listed = (await source.read(source)).filter(
    (job) => job.title && job.url && (source.local || isNearby(job.place))
  )

  const kept = new Map()
  for (const job of listed) {
    const company = job.company || source.name.replace(/ \(.*\)$/, "")
    const category = categorize(job.title, source.category)
    if (!category || NOT_WANTED.test(job.title)) continue
    if (linkCodes(job.url).some((code) => pickedCodes.has(code))) continue
    if (pickedKeys.has(sameJobKey(company, job.title))) continue
    // A chain often has the same job at many shops. Show it once, newest first.
    const key = sameJobKey(company, job.title)
    const same = kept.get(key)
    if (same) same.openings++
    else kept.set(key, { ...job, company, category, openings: 1 })
  }

  const jobs = []
  for (const job of kept.values()) {
    if (!job.complete) {
      const html = await getHtml(job.url).catch(() => "")
      const posting = jobPosting(html)
      const salary = posting?.baseSalary?.value
      job.text ||= plain(posting?.description ?? html.replace(/<(script|style)[^>]*>.*?<\/\1>/gs, " "))
      job.posted ||= posting?.datePosted
      job.type ||= [posting?.employmentType].flat().join(" ")
      job.pay ||= moneyFrom(first(job.text, /pay range:?\s*(\$[\d.,]+ per \w+(?: to \$[\d.,]+ per \w+)?)/i))
      job.pay ||= salary && money(salary.minValue ?? salary.value, salary.maxValue ?? salary.value, salary.unitText)
    }
    const posted = day(job.posted)
    const title = tidyTitle(job.title)
    const more = job.openings - 1
    jobs.push({
      id: `found-${slug(job.company)}-${slug(linkCodes(job.url).at(-1) ?? title)}`,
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
