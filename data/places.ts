// Job boards and company hiring pages, shown on /places.
//
// - Links were checked on 2026-12-24. Indeed, ZipRecruiter, Glassdoor and
//   Snagajob block automatic checks, so open those four yourself. Companies move
//   these pages, so check them all again now and then.
// - Companies are here because they have an office, shop or venue in or near
//   Baton Rouge. Being listed does not mean they are hiring today.

export type Place = {
  name: string
  /** One short line on what it is good for. */
  note: string
  url: string
}

export type PlaceGroup = {
  /** Used in the page link, for example /places#events. */
  id: string
  title: string
  places: Place[]
}

export const placeGroups: PlaceGroup[] = [
  {
    id: "job-boards",
    title: "Job boards",
    places: [
      {
        name: "Indeed",
        note: "All kinds of local jobs.",
        url: "https://www.indeed.com/jobs?l=Baton+Rouge%2C+LA",
      },
      {
        name: "ZipRecruiter",
        note: "Many jobs here link to the company's own ad.",
        url: "https://www.ziprecruiter.com/Jobs/-in-Baton-Rouge,LA",
      },
      {
        name: "LinkedIn Jobs",
        note: "Good for office, tech and engineering jobs.",
        url: "https://www.linkedin.com/jobs/search/?location=Baton%20Rouge%2C%20Louisiana",
      },
      {
        name: "Handshake",
        note: "Internships and first jobs. Sign in with your school email.",
        url: "https://joinhandshake.com/",
      },
      {
        name: "Snagajob",
        note: "Hourly and part-time work.",
        url: "https://www.snagajob.com/",
      },
      {
        name: "Glassdoor",
        note: "Jobs, plus pay and reviews from workers.",
        url: "https://www.glassdoor.com/Job/index.htm",
      },
      {
        name: "NOLA.com Jobs",
        note: "The job board linked from The Advocate.",
        url: "https://jobs.nola.com/",
      },
      {
        name: "Louisiana Works",
        note: "The state's free job service.",
        url: "https://www.laworks.net/",
      },
      {
        name: "WorkNOLA",
        note: "Jobs around New Orleans.",
        url: "https://worknola.com/jobs",
      },
      {
        name: "Idealist",
        note: "Nonprofit jobs and internships.",
        url: "https://www.idealist.org/en/jobs",
      },
    ],
  },
  {
    id: "events",
    title: "Events, hotels & venues",
    places: [
      {
        name: "LSU GameDay jobs",
        note: "Companies that hire for LSU games, on one page.",
        url: "https://lsusports.net/jobs",
      },
      {
        name: "Raising Cane's River Center",
        note: "Concerts, shows and conventions downtown.",
        url: "https://arena.raisingcanesrivercenter.com/venue-info/employment/",
      },
      {
        name: "White Oak Estate & Gardens",
        note: "Weddings and private events.",
        url: "https://www.whiteoakestateandgardens.com/employment-opportunities.html",
      },
      {
        name: "Leigh & Co.",
        note: "Wedding coordinators.",
        url: "https://apply.workable.com/leigh-and-co/",
      },
      {
        name: "Red Stick Event Rentals",
        note: "Event rental crews, based in Baker.",
        url: "https://redstickeventrentals.com/employment/",
      },
      {
        name: "Ascension Party Rentals",
        note: "Tents, tables and party rentals.",
        url: "https://www.ascensionpartyrentals.com/employment/",
      },
      {
        name: "Baton Rouge Marriott",
        note: "Hotel and banquet jobs.",
        url: "https://careers.hireology.com/batonrougemarriott",
      },
      {
        name: "Marriott",
        note: "Search Baton Rouge for its other local hotels.",
        url: "https://careers.marriott.com/",
      },
      {
        name: "Hilton",
        note: "Search Baton Rouge for hotel and event jobs.",
        url: "https://jobs.hilton.com/",
      },
      {
        name: "Bally's",
        note: "Casino and hotel.",
        url: "https://careers.ballys.com/job-search",
      },
      {
        name: "Penn Entertainment",
        note: "Owner of L'Auberge Casino & Hotel.",
        url: "https://www.pennentertainment.com/corp/careers",
      },
      {
        name: "Visit Baton Rouge",
        note: "The city's tourism office.",
        url: "https://www.visitbatonrouge.com/careers/",
      },
      {
        name: "Knock Knock Children's Museum",
        note: "Part-time play staff.",
        url: "https://knockknockmuseum.org/about/join-our-team/",
      },
      {
        name: "Louisiana Art & Science Museum",
        note: "Museum jobs and volunteer work.",
        url: "https://www.lasm.org/work-with-us/",
      },
      {
        name: "Baton Rouge Zoo",
        note: "Guest services, camps and education.",
        url: "https://brzoo.org/about/employment/",
      },
      {
        name: "Main Event",
        note: "Party hosts and event staff.",
        url: "https://www.mainevent.com/careers",
      },
      {
        name: "Topgolf",
        note: "Guest, party and kitchen jobs.",
        url: "https://topgolf.wd501.myworkdayjobs.com/TopgolfCareers",
      },
      {
        name: "Sky Zone",
        note: "Trampoline park party staff.",
        url: "https://www.skyzone.com/careers/",
      },
      {
        name: "Surge Entertainment",
        note: "Bowling, arcade and parties.",
        url: "https://surgefun.com/careers/",
      },
      {
        name: "Cinemark",
        note: "Movie theater jobs at Perkins Rowe.",
        url: "https://careers.cinemark.com/",
      },
      {
        name: "Playfly Sports",
        note: "Runs sponsor events for LSU sports.",
        url: "https://www.playfly.com/careers",
      },
      {
        name: "Allied Universal",
        note: "Event security.",
        url: "https://jobs.aus.com/search-jobs/Baton%20Rouge%2C%20LA",
      },
      {
        name: "IATSE Local 540",
        note: "The union for stagehands.",
        url: "https://iatse540.org/",
      },
      {
        name: "Louisiana Travel Association",
        note: "Job board for hotels and tourism.",
        url: "https://louisianatravelassociation.org/membership/jobs/",
      },
      {
        name: "Hcareers",
        note: "Job board for hotels and events.",
        url: "https://www.hcareers.com/",
      },
      {
        name: "Hospitality Online",
        note: "Job board for hotels.",
        url: "https://www.hospitalityonline.com/jobs",
      },
      {
        name: "TeamWork Online",
        note: "Job board for sports and arenas.",
        url: "https://www.teamworkonline.com/jobs-in-sports",
      },
    ],
  },
  {
    id: "food",
    title: "Food & coffee",
    places: [
      {
        name: "City Group Hospitality",
        note: "City Pork and its other restaurants.",
        url: "https://www.workstream.us/j/f2e31d32/city-pork",
      },
      {
        name: "Drakes Catering",
        note: "Food and drink for LSU's premium seats.",
        url: "https://drakescatering.com/jobs/",
      },
      {
        name: "Raising Cane's",
        note: "Restaurant jobs.",
        url: "https://jobs.raisingcanes.com/",
      },
      {
        name: "Walk-On's",
        note: "Restaurant and bar jobs.",
        url: "https://walk-ons.com/careers",
      },
      {
        name: "Community Coffee",
        note: "The Baton Rouge coffee company.",
        url: "https://www.communitycoffee.com/pages/careers",
      },
      {
        name: "French Truck Coffee",
        note: "Barista jobs.",
        url: "https://recruiting.paylocity.com/recruiting/jobs/All/7d4684f5-855e-4c88-9b46-6dd766750706/French-Truck-Coffee",
      },
      {
        name: "PJ's Coffee",
        note: "Barista jobs, listed by shop.",
        url: "https://pjs-coffee-careers.careerplug.com/jobs",
      },
      {
        name: "Starbucks",
        note: "Barista jobs. Search Baton Rouge.",
        url: "https://apply.starbucks.com/careers",
      },
      {
        name: "Compass Group",
        note: "Runs dining on LSU's campus.",
        url: "https://jobs.compassgroupcareers.com/United_States/",
      },
      {
        name: "Aramark",
        note: "Food at LSU games and Southern University.",
        url: "https://careers.aramark.com/",
      },
      {
        name: "Louisiana Culinary Institute",
        note: "Jobs at the cooking school.",
        url: "https://www.lci.edu/lci-employment",
      },
      {
        name: "Culinary Agents",
        note: "Job board for restaurants.",
        url: "https://culinaryagents.com/",
      },
      {
        name: "Poached",
        note: "Job board for restaurants and bars.",
        url: "https://poachedjobs.com/jobs/all/louisiana?locationLabel=Louisiana",
      },
    ],
  },
  {
    id: "engineering",
    title: "Civil engineering",
    places: [
      {
        name: "Louisiana Engineering Society",
        note: "Local engineering job board.",
        url: "https://www.les-state.org/job-board/",
      },
      {
        name: "ASCE Career Connections",
        note: "National civil engineering job board.",
        url: "https://careers.asce.org/",
      },
      {
        name: "Louisiana DOTD",
        note: "State roads and bridges. Listed with the other state jobs.",
        url: "https://www.governmentjobs.com/careers/louisiana",
      },
      {
        name: "GEC",
        note: "Hires student interns.",
        url: "https://www.gecinc.com/careers/",
      },
      {
        name: "Forte & Tablada",
        note: "Engineering and surveying, with a student internship.",
        url: "https://forteandtablada.com/about-us/careers/",
      },
      {
        name: "Volkert",
        note: "Roads and bridges.",
        url: "https://volkert.com/careers/",
      },
      {
        name: "Neel-Schaffer",
        note: "Engineering, with internships.",
        url: "https://www.neel-schaffer.com/our-careers/",
      },
      {
        name: "Garver",
        note: "Engineering, planning and environmental work.",
        url: "https://garverusa.com/careers",
      },
      {
        name: "Gresham Smith",
        note: "Engineering and design.",
        url: "https://www.greshamsmith.com/careers/life-at-gresham-smith/",
      },
      {
        name: "SAM",
        note: "Surveying and mapping.",
        url: "https://www.sam.biz/careers/",
      },
      {
        name: "Quality Engineering & Surveying",
        note: "Engineering and surveying.",
        url: "https://qesla.com/about-us-1/careers/",
      },
      {
        name: "HNTB",
        note: "Roads and bridges.",
        url: "https://www.hntb.com/careers/",
      },
      {
        name: "AECOM",
        note: "Large engineering firm.",
        url: "https://aecom.com/careers/",
      },
      {
        name: "Westwood",
        note: "Engineering, with a page for interns.",
        url: "https://westwoodps.com/careers",
      },
      {
        name: "Waggoner",
        note: "Water, roads and public works.",
        url: "https://waggonereng.com/careers/",
      },
      {
        name: "Hargrove",
        note: "Engineering for industrial plants.",
        url: "https://hargrove-epc.com/careers-2/",
      },
      {
        name: "HGA",
        note: "Engineering and staffing.",
        url: "https://www.hga-llc.com/careers/",
      },
    ],
  },
  {
    id: "tech",
    title: "Tech",
    places: [
      {
        name: "Dice",
        note: "Job board for tech.",
        url: "https://www.dice.com/jobs?location=Baton+Rouge%2C+LA",
      },
      {
        name: "Built In",
        note: "Job board for tech companies.",
        url: "https://builtin.com/jobs/baton-rouge",
      },
      {
        name: "IBM",
        note: "Search results for Baton Rouge.",
        url: "https://www.ibm.com/careers/search?q=baton%20rouge",
      },
      {
        name: "General Informatics",
        note: "IT support and security.",
        url: "https://geninf.com/careers/",
      },
      {
        name: "Sparkhound",
        note: "IT support and consulting.",
        url: "https://www.sparkhound.com/about/careers/",
      },
      {
        name: "Envoc",
        note: "Builds software and apps.",
        url: "https://envoc.com/careers/",
      },
      {
        name: "365 Labs",
        note: "Software for police and public safety.",
        url: "https://careers.hireology.com/365labs",
      },
      {
        name: "TraceSecurity",
        note: "Cybersecurity.",
        url: "https://www.tracesecurity.com/careers/",
      },
      {
        name: "Gatorworks",
        note: "Web design and marketing, with internships.",
        url: "https://gatorworks.net/careers/",
      },
    ],
  },
  {
    id: "insurance",
    title: "Insurance",
    places: [
      {
        name: "LWCC",
        note: "Workers' comp insurance, with an internship program.",
        url: "https://www.lwcc.com/about/careers",
      },
      {
        name: "Blue Cross Louisiana",
        note: "Health insurance, with college internships.",
        url: "https://careers.lablue.com/",
      },
      {
        name: "Louisiana Farm Bureau",
        note: "Home, car and farm insurance.",
        url: "https://www.lafarmbureau.com/careers",
      },
      {
        name: "State Farm",
        note: "Work for a local agent, or become one.",
        url: "https://www.statefarm.com/careers/become-an-agent/working-for-an-agent",
      },
      {
        name: "HUB International",
        note: "Insurance broker.",
        url: "https://careers.hubinternational.com/us/en",
      },
      {
        name: "Great Insurance Jobs",
        note: "Job board for insurance.",
        url: "https://www.greatinsurancejobs.com/",
      },
    ],
  },
  {
    id: "beauty",
    title: "Beauty & nails",
    places: [
      {
        name: "Paris Parker",
        note: "Aveda salons and spas.",
        url: "https://parisparker.com/about/careers/",
      },
      {
        name: "Woodhouse Spa",
        note: "Nail, skin and massage jobs.",
        url: "https://batonrougeneworleansslidellwoodhousespas.careerplug.com/account",
      },
      {
        name: "European Wax Center",
        note: "Wax specialists and front desk.",
        url: "https://apply.workable.com/europeanwaxcenter/",
      },
      {
        name: "Salon Raybon",
        note: "Stylists, assistants and front desk.",
        url: "https://www.salonraybon.com/careers",
      },
      {
        name: "Palm Beach Tan",
        note: "Beauty consultants.",
        url: "https://palmbeachtan.isolvedhire.com/jobs/",
      },
      {
        name: "Sephora",
        note: "Beauty advisors.",
        url: "https://jobs.sephora.com/",
      },
      {
        name: "Supercuts",
        note: "Stylists.",
        url: "https://jobs.supercuts.com/",
      },
      {
        name: "Great Clips",
        note: "Stylists.",
        url: "https://jobs.greatclips.com/",
      },
      {
        name: "Sport Clips",
        note: "Stylists and barbers.",
        url: "https://jobs.sportclips.com/",
      },
    ],
  },
  {
    id: "public",
    title: "Government & schools",
    places: [
      {
        name: "City of Baton Rouge",
        note: "City-Parish jobs.",
        url: "https://www.brla.gov/1144/Employment-Resources",
      },
      {
        name: "State of Louisiana",
        note: "All state agencies.",
        url: "https://www.governmentjobs.com/careers/louisiana",
      },
      {
        name: "BREC",
        note: "Parks, camps, events and the zoo.",
        url: "https://www.governmentjobs.com/careers/brecla",
      },
      {
        name: "East Baton Rouge Parish Library",
        note: "Library jobs.",
        url: "https://www.ebrpl.com/about/library-jobs/",
      },
      {
        name: "East Baton Rouge Schools",
        note: "School system jobs.",
        url: "https://ebrschools.org/humanresources/careers/",
      },
      {
        name: "LSU",
        note: "Staff and student jobs.",
        url: "https://www.lsu.edu/hrm/careers/index.php",
      },
      {
        name: "Baton Rouge Community College",
        note: "Staff and teaching jobs.",
        url: "https://mybrcc.edu/about-brcc/human-resources/employment_opportunities.php",
      },
      {
        name: "USAJOBS",
        note: "Federal jobs near Baton Rouge.",
        url: "https://www.usajobs.gov/search/results/?l=Baton%20Rouge%2C%20Louisiana",
      },
    ],
  },
  {
    id: "staffing",
    title: "Staffing agencies",
    places: [
      {
        name: "AMMON",
        note: "Event and hospitality staff.",
        url: "https://ammonstaffing.net/services/event-hospitality-staffing-services/",
      },
      {
        name: "Teds Temps",
        note: "Event staff.",
        url: "https://www.tedstemps.com/baton-rouge-la/event-staffing",
      },
      {
        name: "Lofton Staffing",
        note: "Temp and full-time jobs, plus LSU game-day parking.",
        url: "https://lofton.jobs/",
      },
      {
        name: "Express Employment",
        note: "Office, warehouse and trade jobs.",
        url: "https://www.expresspros.com/us-louisiana-baton-rouge/search-jobs",
      },
      {
        name: "Robert Half",
        note: "Office, finance and tech jobs.",
        url: "https://www.roberthalf.com/us/en/locations/la-baton-rouge",
      },
    ],
  },
]
