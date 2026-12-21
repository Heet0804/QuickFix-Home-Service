export function matchService(raw:string){
  const normalize = (value:string) => value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g,' ')
    .trim();

  const query = normalize(raw);

  const keywords = {
    'Electrician': [
      'electrician','electrical','fan','ceiling fan',
      'switch','switchboard','light','lights','bulb',
      'wiring','socket','mcb','fuse','power cut',
      'short circuit','exhaust fan'
    ],

    'Plumber': [
      'plumber','plumbing','tap','shower','pipe',
      'pipe leak','leakage','toilet','flush',
      'drain','water tank','blocked drain','faucet',
      'water leakage'
    ],

    'Carpenter': [
      'carpenter','carpentry','furniture','wood',
      'door','wardrobe','bed','table','chair',
      'cabinet','wooden','polishing'
    ],

    'Painter': [
      'painter','painting','paint','wall painting',
      'interior painting','exterior painting',
      'texture','wall colour','wall color'
    ],

    'Cleaner': [
      'cleaner','cleaning','deep cleaning',
      'house cleaning','home cleaning',
      'bathroom cleaning','kitchen cleaning',
      'sofa cleaning','carpet cleaning',
      'window cleaning'
    ],

    'Mason': [
      'mason','masonry','tiles','tiling',
      'plastering','brick','wall repair',
      'flooring','cement','construction',
      'waterproofing'
    ],

    'Pest Control': [
      'pest','pest control','cockroach',
      'cockroaches','ants','rats','rodents',
      'termites','mosquitoes','bed bugs'
    ],

    'Appliance Repair': [
      'appliance','appliance repair','ac',
      'air conditioner','air conditioning',
      'ac repair','ac servicing','ac installation',
      'fridge','refrigerator','washing machine',
      'microwave','geyser','compressor',
      'gas refill','cctv'
    ],

    'Locksmith': [
      'locksmith','lock','key','door lock',
      'lock repair','key duplication',
      'lock replacement','lost key'
    ],

    'Packers & Movers': [
      'packers','movers','packing','moving',
      'shifting','home shifting','relocation',
      'transportation','unpacking'
    ],

    'Househelp': [
      'househelp','house help','maid',
      'housemaid','domestic help','cook',
      'cooking','laundry','ironing',
      'utensil washing','babysitting',
      'elder care','household chores'
    ],

    'Massage & Wellness': [
      'massage','wellness','spa','salon',
      'facial','waxing','manicure','pedicure',
      'hair spa','threading','body massage'
    ]
  };

  const matches = Object.entries(keywords)
    .map(([category, terms]) => {
      const score = Math.max(
        0,
        ...[category,...terms].map(term => {
          const word = normalize(term);

          if(query === word){
            return 1000 + word.length;
          }

          if(` ${query} `.includes(` ${word} `)){
            return word.length;
          }

          if(query.length>=2 && (
            word.startsWith(query) ||
            word.split(' ').some(part=>part.startsWith(query))
          )){
            return 1;
          }

          return 0;
        })
      );

      return {category, score};
    })
    .filter(item => item.score > 0)
    .sort((a,b) => b.score - a.score);
if(!matches.length)return {kind:"missing" as const};
if(matches.length>1&&matches[0].score===matches[1].score)return {kind:"ambiguous" as const};
return {kind:"match" as const,category:matches[0].category};
}
