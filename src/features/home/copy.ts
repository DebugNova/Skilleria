import type {Locale} from '@/i18n'
// English, Hindi, Assamese. Hindi and Assamese still need a native-language review.
const text={
  title:['Good work is closer than you think.','अच्छा काम आपके सोचने से ज़्यादा पास है।','ভাল কাম আপুনি ভবাতকৈ ওচৰত।'],
  lead:['Find a shift, a full-time job or a freelance project in Guwahati. It’s free to search and apply.',
    'गुवाहाटी में शिफ़्ट, पूर्णकालिक नौकरी या फ़्रीलांस प्रोजेक्ट ढूँढिए। खोजना और आवेदन करना मुफ़्त है।',
    'গুৱাহাটীত শ্বিফ্ট, পূৰ্ণকালীন চাকৰি বা ফ্ৰীলেন্স প্ৰকল্প বিচাৰক। সন্ধান আৰু আবেদন বিনামূলীয়া।'],
  need:['Hiring?','भर्ती कर रहे हैं?','মানুহ নিয়োগ কৰিছে নে?'],
  post:['Post a job','काम पोस्ट करें','কাম প’ষ্ট কৰক'],
  dawn:['We’re starting in Guwahati.','हम गुवाहाटी से शुरू कर रहे हैं।','আমি গুৱাহাটীৰ পৰা আৰম্ভ কৰিছোঁ।'],
  dawnBody:['The rest of Assam and the Northeast come next, then India.','आगे पूरा असम और पूर्वोत्तर, फिर पूरा भारत।','ইয়াৰ পিছত গোটেই অসম আৰু উত্তৰ-পূব, তাৰ পিছত ভাৰত।'],
  scene:['Earth from space. The sun comes out from behind it, the view flies to India at night, and city lights rise. Drag to turn it or use the arrow keys. Press Home to return and Space to pause.',
    'अंतरिक्ष से पृथ्वी। सूरज पीछे से निकलता है, नज़ारा रात के भारत तक पहुँचता है और शहरों की रोशनी उठती है। घुमाने के लिए खींचिए या ऐरो कुंजियाँ दबाइए। लौटने के लिए Home, रोकने के लिए Space।',
    'মহাকাশৰ পৰা পৃথিৱী। সূৰ্য পিছফালৰ পৰা ওলায়, দৃশ্যটো নিশাৰ ভাৰতলৈ উৰি যায় আৰু চহৰৰ পোহৰ উঠে। ঘূৰাবলৈ টানক বা এৰ’ কী টিপক। উভতিবলৈ Home, ৰখাবলৈ Space।'],

  kinds:['Six ways to work','काम करने के छह तरीके','কাম কৰাৰ ছটা উপায়'],
  kindsBody:['Use one account for all of them, and switch whenever your life changes.','सबके लिए एक ही खाता। ज़रूरत बदले तो काम का तरीका भी बदलिए।','সকলোৰে বাবে এটাই একাউণ্ট। প্ৰয়োজন সলনি হ’লে কামৰ ধৰণো সলাওক।'],
  gig:['One shift, or a few days. You see the pay and the payday before you apply. No CV needed.','एक शिफ़्ट या कुछ दिन। आवेदन से पहले मज़दूरी और भुगतान की तारीख दिखती है। CV ज़रूरी नहीं।','এটা শ্বিফ্ট বা কেইদিনমান। আবেদনৰ আগতেই মজুৰি আৰু পইচা পোৱাৰ দিন দেখে। CV নালাগে।'],
  part:['The same hours on set days each week, so you can study or keep another job.','हर हफ़्ते तय दिनों पर वही समय, ताकि पढ़ाई या दूसरा काम भी चले।','প্ৰতি সপ্তাহত নিৰ্দিষ্ট দিনত একে সময়, যাতে পঢ়া বা আন কামো চলে।'],
  full:['A monthly salary, with probation and benefits written down before you say yes.','मासिक वेतन। प्रोबेशन और सुविधाएँ हाँ कहने से पहले लिखी मिलती हैं।','মাহেকীয়া দৰমহা। প্ৰবেচন আৰু সুবিধা হয় বোলাৰ আগতেই লিখিত।'],
  contract:['Skilled work with a clear scope, a named supervisor and an end date.','हुनर का काम, साफ़ दायरा, तय सुपरवाइज़र और अंतिम तारीख के साथ।','দক্ষতাৰ কাম, স্পষ্ট পৰিসৰ, নিৰ্দিষ্ট চুপাৰভাইজাৰ আৰু শেষ তাৰিখৰ সৈতে।'],
  services:['Offer cleaning or home organising. You set your rate, your hours and your areas.','सफ़ाई या घर सँवारने की सेवा दीजिए। दर, समय और इलाके आप तय करते हैं।','চাফাই বা ঘৰ সজোৱাৰ সেৱা দিয়ক। দৰ, সময় আৰু এলেকা আপুনি ঠিক কৰে।'],
  freelance:['Remote projects split into milestones, with revisions agreed before you start.','दूर से होने वाले प्रोजेक्ट, चरणों में बँटे, बदलाव की शर्तें पहले से तय।','দূৰৰ পৰা কৰিব পৰা প্ৰকল্প, পৰ্যায়ত ভাগ কৰা, সংশোধনৰ চৰ্ত আগতেই ঠিক।'],
  browse:['Browse','देखें','চাওক'],

  open:['Open now in Guwahati','गुवाहाटी में अभी खुले काम','গুৱাহাটীত এতিয়া মুকলি কাম'],
  first:['Five answers before you apply','आवेदन से पहले पाँच जवाब','আবেদনৰ আগতে পাঁচটা উত্তৰ'],
  firstBody:['An employer can’t publish a job until all five are filled in.','जब तक ये पाँचों नहीं भरे जाते, नियोक्ता काम प्रकाशित नहीं कर सकता।','এই পাঁচোটা নভৰালৈকে নিয়োগকৰ্তাই কাম প্ৰকাশ কৰিব নোৱাৰে।'],
  q1:['What does it pay?','कितने पैसे मिलेंगे?','কিমান পইচা পাম?'],
  a1:['The amount, and whether it’s per hour, shift or month.','रकम, और वह घंटे, शिफ़्ट या महीने की है।','পৰিমাণ, আৰু ই ঘণ্টা, শ্বিফ্ট নে মাহৰ।'],
  q2:['When do I work?','काम कब है?','কাম কেতিয়া?'],
  a2:['Start and end times, in India time.','शुरू और ख़त्म होने का समय, भारतीय समय में।','আৰম্ভ আৰু শেষৰ সময়, ভাৰতীয় সময়ত।'],
  q3:['Where is it?','काम कहाँ है?','কাম ক’ত?'],
  a3:['The part of the city, so you can plan the trip.','शहर का इलाका, ताकि आप आने-जाने का हिसाब लगा सकें।','চহৰৰ এলেকা, যাতে যাতায়াতৰ হিচাপ কৰিব পাৰে।'],
  q4:['When do I get paid?','पैसे कब मिलेंगे?','পইচা কেতিয়া পাম?'],
  a4:['A payment date you can hold the employer to.','भुगतान की पक्की तारीख।','পইচা দিয়াৰ নিৰ্দিষ্ট তাৰিখ।'],
  q5:['What if someone cancels?','कोई रद्द करे तो?','কোনোবাই বাতিল কৰিলে?'],
  a5:['The notice each side has to give.','दोनों पक्षों को कितनी पहले बताना होगा।','দুয়োপক্ষই কিমান আগতে জনাব লাগিব।'],
  listing:['Example listing','उदाहरण के लिए','উদাহৰণ'],
  seen:['What applicants will see','आवेदकों को क्या दिखेगा','আবেদনকাৰীয়ে কি দেখিব'],
  seenBody:['Clear terms save both sides a phone call. Fill in these five and your job can go to review.','साफ़ जानकारी से सवाल कम आते हैं। ये पाँच बातें भरिए और आपका काम समीक्षा के लिए जा सकता है।','স্পষ্ট তথ্যই প্ৰশ্ন কমায়। এই পাঁচটা ভৰাওক আৰু আপোনাৰ কাম পৰ্যালোচনালৈ যাব পাৰে।'],
  gWork:['The work','काम','কাম'],gPay:['Pay','भुगतान','মজুৰি'],gTime:['Hours','समय','সময়'],gPlace:['Place','जगह','ঠাই'],
  gNeed:['What you need','क्या चाहिए','কি লাগে'],gRules:['If plans change','योजना बदले तो','পৰিকল্পনা সলনি হ’লে'],
  apply:['Apply for this job','इस काम के लिए आवेदन करें','এই কামৰ বাবে আবেদন কৰক'],
  by:['Apply by','आवेदन की सीमा','আবেদনৰ শেষ সময়'],
  starts:['Starts','शुरू','আৰম্ভ'],
  hotel:['A hotel on GS Road','GS रोड का एक होटल','GS ৰোডৰ এখন হোটেল'],
  role:['Banquet server','बैंक्वेट सर्वर','বেংকুৱেট চাৰ্ভাৰ'],
  e2:['Sat, 4:00 to 9:00 pm','शनि, शाम 4:00 से 9:00','শনি, আবেলি ৪:০০ৰ পৰা ৯:০০'],
  e4:['Paid on Sunday, the day after','रविवार को भुगतान, अगले दिन','দেওবাৰে পইচা, পিছদিনা'],
  e5:['Either side can cancel up to 6 hours before','दोनों पक्ष 6 घंटे पहले तक रद्द कर सकते हैं','দুয়োপক্ষই ৬ ঘণ্টা আগলৈকে বাতিল কৰিব পাৰে'],

  never:['Never pay to get work.','काम पाने के लिए कभी पैसे न दें।','কাম পাবলৈ কেতিয়াও পইচা নিদিব।'],
  neverBody:['If an employer asks for a deposit, a registration fee or security money, don’t pay it. Report the listing.',
    'कोई नियोक्ता जमा, पंजीकरण शुल्क या सिक्योरिटी माँगे तो मत दीजिए। उस काम की रिपोर्ट कीजिए।',
    'কোনো নিয়োগকৰ্তাই জমা, পঞ্জীয়ন মাচুল বা চিকিউৰিটি বিচাৰিলে নিদিব। সেই কামটোৰ অভিযোগ দিয়ক।'],
  neverLink:['How to stay safe','सुरक्षित कैसे रहें','সুৰক্ষিত কেনেকৈ থাকিব'],

  row:['Experience you can show','अनुभव जो आप दिखा सकें','দেখুৱাব পৰা অভিজ্ঞতা'],
  rowBody:['When you and the employer both confirm a shift, it’s added to your Skill Passport. Show it to the next employer, or keep it private. You decide.',
    'जब आप और नियोक्ता दोनों शिफ़्ट की पुष्टि करते हैं, वह आपके स्किल पासपोर्ट में जुड़ जाती है। अगले नियोक्ता को दिखाइए या निजी रखिए। फ़ैसला आपका।',
    'আপুনি আৰু নিয়োগকৰ্তা দুয়ো শ্বিফ্ট নিশ্চিত কৰিলে ই আপোনাৰ স্কিল পাছপ’ৰ্টত যোগ হয়। পৰৱৰ্তী নিয়োগকৰ্তাক দেখুৱাওক বা ব্যক্তিগত ৰাখক। সিদ্ধান্ত আপোনাৰ।'],
  add:['Confirm a shift','एक शिफ़्ट की पुष्टि करें','এটা শ্বিফ্ট নিশ্চিত কৰক'],
  again:['Start again','फिर से शुरू','আকৌ আৰম্ভ'],
  example:['Example','उदाहरण','উদাহৰণ'],
  count:['confirmed shifts','पुष्ट शिफ़्टें','টা নিশ্চিত শ্বিফ্ট'],
  both:['Confirmed by both','दोनों ने पुष्टि की','দুয়ো নিশ্চিত কৰিছে'],
  shift1:['Banquet server','बैंक्वेट सर्वर','বেংকুৱেট চাৰ্ভাৰ'],
  shift2:['Stock count','स्टॉक गिनती','ষ্টকৰ হিচাপ'],
  shift3:['Event usher','कार्यक्रम सहायक','অনুষ্ঠানৰ সহায়ক'],
  shift4:['Kitchen helper','रसोई सहायक','ৰান্ধনীশালৰ সহায়ক'],
  shift5:['Front desk','फ़्रंट डेस्क','ফ্ৰণ্ট ডেস্ক'],

  worker:['Looking for work?','काम ढूँढ रहे हैं?','কাম বিচাৰিছে নে?'],
  workerBody:['Search what’s open near you. You only need an account when you apply.','अपने पास के खुले काम देखिए। खाता सिर्फ़ आवेदन के समय चाहिए।','ওচৰৰ মুকলি কাম চাওক। একাউণ্ট কেৱল আবেদনৰ সময়ত লাগে।'],
  staff:['Need people?','लोग चाहिए?','মানুহ লাগে নে?'],
  staffBody:['Set the job, hours and pay. Review who applies, agree the terms and confirm the shift together.','काम, समय और मज़दूरी तय कीजिए। आवेदन देखिए, शर्तें तय कीजिए और साथ मिलकर शिफ़्ट की पुष्टि कीजिए।','কাম, সময় আৰু মজুৰি ঠিক কৰক। আবেদন চাওক, চৰ্ত ঠিক কৰক আৰু একেলগে শ্বিফ্ট নিশ্চিত কৰক।'],
  sample:['Sample','नमूना','নমুনা'],
  sampleNote:['Sample listings for testing. These are not real jobs.','परीक्षण के नमूने। ये असली काम नहीं हैं।','পৰীক্ষাৰ নমুনা। এইবোৰ প্ৰকৃত কাম নহয়।'],
  urgent:['Urgent','तत्काल','জৰুৰী'],
  one:['place left','जगह बाकी','টা পদ বাকী'],
  left:['places left','जगह बाकी','টা পদ বাকী'],
} satisfies Record<string,[string,string,string]>
export type HomeKey=keyof typeof text
export const homeCopy=(lang:Locale)=>(key:HomeKey)=>text[key][lang==='hi'?1:lang==='as'?2:0]

const trades:[string,string,string][]=[
  ['Nurse','नर्स','নাৰ্ছ'],['Electrician','इलेक्ट्रीशियन','ইলেক্ট্ৰিচিয়ান'],['Weaver','बुनकर','শিপিনী'],
  ['Tailor','दर्ज़ी','দৰ্জী'],['Cook','रसोइया','ৰান্ধনি'],['Developer','डेवलपर','ডেভেলপাৰ'],
  ['Teacher','शिक्षक','শিক্ষক'],['Welder','वेल्डर','ৱেল্ডাৰ'],['Accountant','अकाउंटेंट','একাউণ্টেণ্ট'],
  ['Mason','राजमिस्त्री','ৰাজমিস্ত্ৰী'],['Driver','ड्राइवर','চালক']]
// The question as it is asked across India, placed where that language is widely spoken.
const asked:[string,string,number,number][]=[
  ['as','কাম আছে নে?',94.7,26.6],['pa','ਕੰਮ ਹੈ?',75.4,31.1],['ta','வேலை இருக்கா?',78.6,10.9],['gu','કામ છે?',71.3,22.7],
  ['bn','কাজ আছে?',87.3,22.2],['kn','ಕೆಲಸ ಇದೆಯಾ?',75.9,14.6],['hi','काम है?',79.4,27.4],['te','పని ఉందా?',79.6,17.4],
  ['mr','काम आहे का?',75.2,19.6],['or','କାମ ଅଛି କି?',84.4,20.4],['ml','പണി ഉണ്ടോ?',76.5,10.3]]
export const asks=(lang:Locale)=>asked.map(([code,question,lon,lat],i)=>
  ({code,question,below:code==='as'||code==='bn',place:lon+','+lat,trade:trades[i][lang==='hi'?1:lang==='as'?2:0]}))
