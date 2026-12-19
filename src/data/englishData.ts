export interface EnglishLocation {
  city: string;
  state: string;
  postalCode: string;
}

export const ENGLISH_MALE_NAMES = [
  'James', 'Michael', 'David', 'Daniel', 'Matthew', 'Andrew', 'Joshua', 'Christopher',
  'Benjamin', 'Samuel', 'Alexander', 'Ethan', 'Noah', 'Lucas', 'Henry', 'Nathan',
  'Oliver', 'Thomas', 'Ryan', 'William', 'Jack', 'Liam', 'Owen', 'Caleb',
] as const;

export const ENGLISH_FEMALE_NAMES = [
  'Emily', 'Sarah', 'Hannah', 'Olivia', 'Sophia', 'Grace', 'Chloe', 'Natalie',
  'Victoria', 'Rachel', 'Lauren', 'Emma', 'Charlotte', 'Amelia', 'Mia', 'Ava',
  'Abigail', 'Madison', 'Zoe', 'Lily', 'Nora', 'Claire', 'Ella', 'Anna',
] as const;

export const ENGLISH_SURNAMES = [
  'Anderson', 'Thompson', 'Martinez', 'Robinson', 'Clark', 'Lewis', 'Walker', 'Hall',
  'Allen', 'Young', 'King', 'Wright', 'Scott', 'Green', 'Baker', 'Adams',
  'Nelson', 'Carter', 'Mitchell', 'Perez', 'Roberts', 'Turner', 'Phillips', 'Campbell',
  'Parker', 'Evans', 'Edwards', 'Collins', 'Stewart', 'Morris', 'Rogers', 'Reed',
  'Cook', 'Morgan', 'Bell', 'Murphy', 'Bailey', 'Rivera', 'Cooper', 'Richardson',
] as const;

export const ENGLISH_STREETS = [
  'Oak Street', 'Maple Avenue', 'Pine Road', 'Cedar Lane', 'Elm Boulevard',
  'Harbor View Drive', 'Sunset Terrace', 'Riverbend Way', 'Parkside Avenue', 'Highland Road',
  'Willow Creek Lane', 'Broad Street', 'Market Street', 'Meadowbrook Drive', 'Summit Avenue',
  'Forest Hill Road', 'Lakeside Drive', 'Orchard Street', 'Chestnut Avenue', 'Beacon Street',
] as const;

export const ENGLISH_LOCATIONS: readonly EnglishLocation[] = [
  { city: 'Seattle', state: 'WA', postalCode: '98101' },
  { city: 'Austin', state: 'TX', postalCode: '78701' },
  { city: 'San Francisco', state: 'CA', postalCode: '94105' },
  { city: 'New York', state: 'NY', postalCode: '10001' },
  { city: 'Boston', state: 'MA', postalCode: '02108' },
  { city: 'Chicago', state: 'IL', postalCode: '60601' },
  { city: 'Denver', state: 'CO', postalCode: '80202' },
  { city: 'Portland', state: 'OR', postalCode: '97204' },
  { city: 'Atlanta', state: 'GA', postalCode: '30303' },
  { city: 'Miami', state: 'FL', postalCode: '33101' },
  { city: 'San Diego', state: 'CA', postalCode: '92101' },
  { city: 'Minneapolis', state: 'MN', postalCode: '55401' },
  { city: 'Raleigh', state: 'NC', postalCode: '27601' },
  { city: 'Phoenix', state: 'AZ', postalCode: '85004' },
  { city: 'Nashville', state: 'TN', postalCode: '37201' },
  { city: 'Salt Lake City', state: 'UT', postalCode: '84101' },
  { city: 'Columbus', state: 'OH', postalCode: '43215' },
  { city: 'Charlotte', state: 'NC', postalCode: '28202' },
  { city: 'Philadelphia', state: 'PA', postalCode: '19103' },
  { city: 'Dallas', state: 'TX', postalCode: '75201' },
  { city: 'Tampa', state: 'FL', postalCode: '33602' },
  { city: 'Indianapolis', state: 'IN', postalCode: '46204' },
  { city: 'Pittsburgh', state: 'PA', postalCode: '15222' },
  { city: 'Sacramento', state: 'CA', postalCode: '95814' },
  { city: 'Madison', state: 'WI', postalCode: '53703' },
  { city: 'Kansas City', state: 'MO', postalCode: '64106' },
  { city: 'Orlando', state: 'FL', postalCode: '32801' },
  { city: 'Honolulu', state: 'HI', postalCode: '96813' },
  { city: 'Bellevue', state: 'WA', postalCode: '98004' },
  { city: 'Irvine', state: 'CA', postalCode: '92618' },
] as const;

export const ENGLISH_SENTENCES = [
  'Quality assurance engineers rely on realistic mock datasets to validate application workflows end to end.',
  'Generating reproducible records with a deterministic seed simplifies regression testing across releases.',
  'Character length constraints help verify form input limits and database column truncation behavior.',
  'Automated browser testing confirms that critical user journeys remain reliable after every code update.',
  'Mock image files with custom pixel dimensions ensure responsive layouts render cleanly on every device.',
  'Uploading documents with exact byte sizes helps teams verify server validation and storage quotas.',
  'Preserving leading zeros in spreadsheet exports prevents phone numbers and identification codes from breaking.',
  'Clear error messages guide users immediately when an input falls outside the permitted boundary range.',
  'Separating data generation, image creation, and document builders into dedicated tabs keeps the interface focused.',
  'Running positive, negative, and boundary test cases together uncovers subtle defects before launch.',
  'All generated personal records are completely synthetic and safe to share inside test environments.',
  'Unicode support ensures both Thai and English characters display accurately without encoding issues.',
  'Structured exports in JSON and CSV formats integrate smoothly with automated test pipelines and APIs.',
  'Validating checksum digits locally catches malformed national ID inputs long before hitting the backend.',
  'Testing minimum and maximum boundaries prevents unexpected crashes when handling extreme user inputs.',
  'Consistent test fixtures reduce flakiness and accelerate root cause analysis whenever a check fails.',
  'Modern web applications can generate binary files directly in the browser without costly server backends.',
  'Keeping the file generation limit at 150 MB protects browser memory while covering large upload scenarios.',
  'Clean modular TypeScript code makes test suites and generator utilities easy to extend and maintain.',
  'Every generated file stays compliant with its container specification so standard viewers open it properly.',
  'Continuous feedback between unit checks and browser automation keeps product quality high.',
  'Designing realistic page breaks inside generated Word files helps verify multi-page document previews.',
  'Embedding an open Thai font ensures crisp glyph rendering inside exported PDF test documents.',
  'Engineers can switch between exact byte targets and content-driven sizing depending on the test goal.',
  'Tracking state across navigation tabs allows testers to adjust multiple scenarios without retyping inputs.',
  'Well-documented test repositories serve as a practical portfolio demonstrating software testing expertise.',
  'Fast feedback loops allow developers to fix failures promptly and confirm full stability before deployment.',
  'Readable test assertions make it immediately clear why a regression occurred in continuous integration.',
  'Testing extreme aspect ratios ensures thumbnail generators crop and scale images predictably.',
  'Thoughtful software testing combines automation precision with realistic everyday user scenarios.',
] as const;
