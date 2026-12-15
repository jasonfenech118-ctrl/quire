// Original lessons and exercises (written for this app).
// Each exercise: [sentence with ___ for the gap, accepted answer, other accepted answers...]
window.UNITS = [
{ id:'pres-cont', title:'Present continuous — I am doing',
  explain:`<p><b>Form:</b> am / is / are + verb-<i>ing</i></p>
  <p><b>Use it for:</b></p><ul>
  <li>something happening <b>right now</b>: <i>Look — the kids are building a snowman.</i></li>
  <li>something going on <b>around now</b> (not finished): <i>I'm reading a great novel this month.</i></li>
  <li>a <b>change in progress</b>: <i>Prices are going up again.</i></li></ul>
  <p class="tip">Negative: <i>She isn't working today.</i> Question: <i>Are you listening?</i></p>`,
  ex:[['Shh! The baby ___ (sleep).','is sleeping'],
      ['Can you call back later? We ___ (have) dinner.','are having'],
      ['Mark ___ (not / work) today — he\'s at home.','is not working'],
      ['Your English ___ (get) better every week.','is getting'],
      ['Why ___ (you / laugh)?','are you laughing'],
      ['Look! It ___ (snow).','is snowing'],
      ['I ___ (look) for a new flat at the moment.','am looking'],
      ['They ___ (build) a new bridge near my house.','are building']]},

{ id:'pres-simple', title:'Present simple — I do',
  explain:`<p><b>Form:</b> I/you/we/they <i>work</i> · he/she/it <i>works</i></p>
  <p><b>Use it for:</b></p><ul>
  <li><b>habits</b>: <i>I go swimming on Tuesdays.</i></li>
  <li><b>facts</b>: <i>The moon goes round the earth.</i></li>
  <li><b>timetables</b>: <i>The museum closes at six.</i></li></ul>
  <p class="tip">Questions and negatives use <b>do / does</b>: <i>Does she drive? He doesn't drive.</i> (not <s>doesn't drives</s>)</p>`,
  ex:[['Water ___ (freeze) at 0°C.','freezes'],
      ['My brother ___ (work) in a hospital.','works'],
      ['We ___ (not / eat) meat.','do not eat'],
      ['How often ___ (you / go) to the gym?','do you go'],
      ['The shop ___ (open) at nine.','opens'],
      ['She ___ (not / like) coffee.','does not like'],
      ['What ___ (this word / mean)?','does this word mean'],
      ['Cats ___ (sleep) a lot.','sleep']]},

{ id:'simple-vs-cont', title:'I do or I am doing?',
  explain:`<table class="cmp"><tr><th>Present simple</th><th>Present continuous</th></tr>
  <tr><td>in general, repeated</td><td>now, temporary</td></tr>
  <tr><td><i>I usually walk to work.</i></td><td><i>Today I'm taking the bus.</i></td></tr>
  <tr><td><i>My parents live in Lisbon.</i></td><td><i>I'm living with a friend until I find a flat.</i></td></tr></table>
  <p class="tip"><b>always + continuous</b> = too often, annoying: <i>You're always losing your keys!</i></p>`,
  ex:[['I usually ___ (walk) to work.','walk'],
      ['Today I ___ (take) the bus because it\'s raining.','am taking'],
      ['Water ___ (boil) at 100°C.','boils'],
      ['Careful! The water ___ (boil).','is boiling'],
      ['She ___ (stay) with her aunt until she finds a flat.','is staying'],
      ['My parents ___ (live) in Lisbon. They\'ve always lived there.','live'],
      ['You ___ (always / lose) your keys! It\'s so annoying.','are always losing'],
      ['What ___ (you / usually / do) at weekends?','do you usually do']]},

{ id:'state-verbs', title:'Verbs we don\'t use in the continuous',
  explain:`<p>Some verbs describe <b>states</b>, not actions. We normally use them in the simple form:</p>
  <p class="words">know · understand · believe · want · need · like · love · prefer · belong · seem · mean · remember</p>
  <p><i>I know her.</i> (not <s>I'm knowing</s>) · <i>Do you understand?</i></p>
  <p><b>think</b>: opinion → simple (<i>I think you're right</i>); considering → continuous (<i>I'm thinking about moving</i>).</p>`,
  ex:[['I ___ (not / understand) this question.','do not understand'],
      ['This bag ___ (belong) to Sara.','belongs'],
      ['I ___ (think) about changing my job. I haven\'t decided yet.','am thinking'],
      ['I ___ (think) you\'re right.','think'],
      ['___ (you / want) a sandwich?','do you want'],
      ['He ___ (seem) tired today.','seems'],
      ['I ___ (need) your help, please.','need'],
      ['We ___ (know) each other very well.','know']]},

{ id:'past-simple', title:'Past simple — I did',
  explain:`<p><b>Use it for</b> finished actions at a finished time: <i>yesterday, last week, in 2015, two days ago</i>.</p>
  <p>Regular: <i>work → worked, stop → stopped</i>. Irregular: <i>go → went, see → saw, buy → bought</i>.</p>
  <p class="tip">Questions/negatives: <b>did / didn't + base verb</b>: <i>Did you see it? I didn't go.</i> (not <s>didn't went</s>)</p>`,
  ex:[['I ___ (see) a great film yesterday.','saw'],
      ['We ___ (not / go) out last night.','did not go'],
      ['___ (you / enjoy) the party?','did you enjoy'],
      ['She ___ (buy) a new phone last week.','bought'],
      ['They ___ (arrive) at 10 p.m.','arrived'],
      ['I ___ (be) very tired, so I went to bed.','was'],
      ['He ___ (not / have) time to call.','did not have'],
      ['Where ___ (you / go) on holiday?','did you go']]},

{ id:'past-cont', title:'Past continuous — I was doing',
  explain:`<p><b>Form:</b> was / were + verb-<i>ing</i></p>
  <p>Use it for something <b>in the middle</b> of happening at a past moment: <i>At 9 p.m. I was cooking.</i></p>
  <p>Often together with the past simple: a longer action (continuous) is interrupted by a short one (simple):</p>
  <p><i>The phone <b>rang</b> while I <b>was cooking</b>.</i></p>`,
  ex:[['At 8 o\'clock last night I ___ (watch) TV.','was watching'],
      ['The phone rang while we ___ (eat).','were eating'],
      ['It ___ (rain) when I left the office.','was raining'],
      ['I ___ (cut) my finger while I was cooking.','cut'],
      ['What ___ (you / do) at midnight?','were you doing'],
      ['She ___ (not / listen) when the teacher explained it.','was not listening'],
      ['When I arrived, they ___ (have) dinner, so I joined them.','were having'],
      ['He ___ (fall) asleep during the film.','fell']]},

{ id:'pres-perf-1', title:'Present perfect — results, just, already, yet',
  explain:`<p><b>Form:</b> have / has + past participle (<i>done, lost, eaten, gone</i>)</p>
  <p>A past action with a <b>result now</b>: <i>I've lost my wallet.</i> (I don't have it now)</p>
  <ul><li><b>just</b> = a moment ago: <i>She's just left.</i></li>
  <li><b>already</b> = sooner than expected: <i>We've already eaten.</i></li>
  <li><b>yet</b> = in questions/negatives: <i>Have you finished yet? I haven't decided yet.</i></li></ul>
  <p class="tip"><b>gone to</b> = still there · <b>been to</b> = went and came back</p>`,
  ex:[['Oh no! I ___ (lose) my wallet.','have lost'],
      ['___ (you / finish) your homework yet?','have you finished'],
      ['She ___ (just / leave).','has just left'],
      ['We ___ (already / eat).','have already eaten'],
      ['He isn\'t here. He ___ (go) to the bank.','has gone'],
      ['I ___ (not / decide) yet.','have not decided'],
      ['Look, someone ___ (break) the window!','has broken'],
      ['The price of bread ___ (go up) again.','has gone up']]},

{ id:'pres-perf-2', title:'Present perfect — experience',
  explain:`<p>Use the present perfect for experiences in your life <b>up to now</b> (no finished time):</p>
  <p><i>Have you ever been to Japan? I've never eaten sushi. She's read it three times.</i></p>
  <p>Also with unfinished time: <i>today, this week, recently</i>.</p>
  <p class="tip">After <b>It's the first time…</b> and superlatives: <i>It's the first time I've driven a car. It's the best meal I've ever had.</i></p>`,
  ex:[['___ (you / ever / be) to Japan?','have you ever been'],
      ['I ___ (never / eat) sushi.','have never eaten'],
      ['This is the first time I ___ (drive) a car.','have driven'],
      ['She ___ (read) that book three times.','has read'],
      ['It\'s the best meal I ___ (ever / have).','have ever had'],
      ['We ___ (not / see) Tom this week.','have not seen'],
      ['How many countries ___ (you / visit)?','have you visited'],
      ['I ___ (be) to Paris twice.','have been']]},

{ id:'pres-perf-cont', title:'Present perfect continuous — I have been doing',
  explain:`<p><b>Form:</b> have / has been + verb-<i>ing</i></p>
  <ul><li>an activity that <b>has just stopped</b> and you can see the effect: <i>Your hands are dirty — have you been fixing the bike?</i></li>
  <li>an activity that <b>started in the past and is still going on</b>, often with <i>how long, for, since</i>: <i>It's been raining since 8 a.m.</i></li></ul>`,
  ex:[['I\'m tired. I ___ (work) all day.','have been working'],
      ['It ___ (rain) since this morning.','has been raining'],
      ['How long ___ (you / wait)?','have you been waiting'],
      ['Why are your hands dirty? ___ (you / fix) the bike?','have you been fixing'],
      ['She ___ (learn) English for two years.','has been learning'],
      ['We ___ (look) for you everywhere!','have been looking'],
      ['He ___ (not / feel) well recently.','has not been feeling'],
      ['They ___ (play) tennis since 3 o\'clock.','have been playing']]},

{ id:'pp-simple-vs-cont', title:'I have done or I have been doing?',
  explain:`<table class="cmp"><tr><th>Simple — the result</th><th>Continuous — the activity</th></tr>
  <tr><td><i>I've painted the kitchen.</i> (it's finished)</td><td><i>I've been painting the kitchen.</i> (that's why I'm covered in paint)</td></tr>
  <tr><td><b>how many / how much</b>: <i>She's written five emails.</i></td><td><b>how long</b>: <i>She's been writing emails all morning.</i></td></tr></table>
  <p class="tip">State verbs stay simple: <i>I've known him for years.</i> (not <s>been knowing</s>)</p>`,
  ex:[['I ___ (paint) the kitchen. It looks great now.','have painted'],
      ['I ___ (paint) the kitchen — that\'s why I\'m covered in paint.','have been painting'],
      ['She ___ (write) five emails this morning.','has written'],
      ['She ___ (write) emails all morning.','has been writing'],
      ['How many pages ___ (you / read)?','have you read'],
      ['How long ___ (you / read) that book?','have you been reading'],
      ['I ___ (know) him for ten years.','have known'],
      ['Somebody ___ (eat) all the biscuits! The box is empty.','has eaten']]},

{ id:'for-since', title:'for and since · how long and when',
  explain:`<p><b>for</b> + a period of time: <i>for two hours, for ten years, for ages</i></p>
  <p><b>since</b> + the starting point: <i>since 8 o'clock, since Monday, since 2019</i></p>
  <p><b>How long…?</b> → present perfect: <i>How long have you had this car?</i></p>
  <p><b>When…?</b> → past simple: <i>When did you buy it?</i></p>`,
  ex:[['I\'ve lived here ___ 2019.','since'],
      ['We\'ve been waiting ___ an hour.','for'],
      ['She hasn\'t called ___ last week.','since'],
      ['They\'ve been married ___ twenty years.','for'],
      ['I haven\'t seen him ___ ages.','for'],
      ['He\'s been ill ___ Monday.','since'],
      ['When ___ (you / start) your course?','did you start'],
      ['How long ___ (you / have) this car?','have you had']]},

{ id:'pp-vs-past', title:'I have done or I did?',
  explain:`<table class="cmp"><tr><th>Present perfect</th><th>Past simple</th></tr>
  <tr><td>time up to <b>now</b>: <i>today, this week, ever, since</i></td><td><b>finished</b> time: <i>yesterday, last year, ago, in 2010</i></td></tr>
  <tr><td><i>I've lost my key. Can you help?</i></td><td><i>I lost my key yesterday.</i></td></tr>
  <tr><td><i>We've lived here since 2015.</i> (still here)</td><td><i>She worked there from 2010 to 2014.</i></td></tr></table>
  <p class="tip">Questions with <b>When…?</b> always take the past simple.</p>`,
  ex:[['I ___ (lose) my key yesterday.','lost'],
      ['I ___ (lose) my key — can you help me look for it?','have lost'],
      ['Shakespeare ___ (write) many plays.','wrote'],
      ['___ (you / see) Anna this morning? (It\'s evening now.)','did you see'],
      ['We ___ (live) here since 2015.','have lived'],
      ['When ___ (you / arrive)?','did you arrive'],
      ['She ___ (work) in a bank from 2010 to 2014.','worked'],
      ['I ___ (not / eat) anything today. I\'m starving.','have not eaten']]},

{ id:'past-perf', title:'Past perfect — I had done',
  explain:`<p><b>Form:</b> had + past participle</p>
  <p>Use it to go <b>further back</b> from a past moment — something that happened <b>before</b> another past event:</p>
  <p><i>When I got to the station, the train <b>had</b> already <b>left</b>.</i></p>
  <p><i>I didn't recognise her. I <b>had</b> never <b>met</b> her before.</i></p>`,
  ex:[['When I got to the station, the train ___ (already / leave).','had already left'],
      ['I didn\'t know her — I ___ (never / meet) her before.','had never met'],
      ['She was hungry because she ___ (not / eat) all day.','had not eaten'],
      ['By the time we arrived, the film ___ (start).','had started','had already started'],
      ['I ___ (see) the film before, so I didn\'t go.','had seen'],
      ['After they ___ (finish) dinner, they went for a walk.','had finished','finished'],
      ['He told me he ___ (lose) his job.','had lost'],
      ['The house was quiet. Everyone ___ (go) to bed.','had gone']]},

{ id:'past-perf-cont', title:'Past perfect continuous — I had been doing',
  explain:`<p><b>Form:</b> had been + verb-<i>ing</i></p>
  <p>An activity that was going on <b>before</b> a past moment (often with a visible effect):</p>
  <p><i>His eyes were red. He <b>had been crying</b>.</i></p>
  <p><i>We <b>had been walking</b> for hours when we found a café.</i></p>
  <p class="tip">State verbs stay simple: <i>We had known each other for years.</i></p>`,
  ex:[['His eyes were red. He ___ (cry).','had been crying'],
      ['We ___ (walk) for hours when we found a café.','had been walking'],
      ['The ground was wet. It ___ (rain).','had been raining'],
      ['She was out of breath because she ___ (run).','had been running'],
      ['They ___ (wait) for an hour when the bus finally came.','had been waiting'],
      ['I ___ (work) there for five years when the company closed.','had been working'],
      ['He was tired because he ___ (drive) all night.','had been driving'],
      ['We ___ (know) each other for years.','had known']]},

{ id:'used-to', title:'used to',
  explain:`<p><b>used to + verb</b> = something you did regularly, or something that was true, in the past but <b>not now</b>:</p>
  <p><i>I used to play the piano. There used to be a cinema here.</i></p>
  <p>Questions/negatives: <i>Did you <b>use</b> to…? I didn't <b>use</b> to…</i> (no <i>d</i>)</p>
  <p class="tip">Different: <b>be / get used to + -ing</b> = be / become familiar with: <i>I'm used to getting up early.</i></p>`,
  ex:[['I ___ (play) the piano as a child, but I stopped.','used to play'],
      ['There ___ (be) a cinema here. Now it\'s a supermarket.','used to be'],
      ['___ you use to live in London?','did'],
      ['She didn\'t ___ (like) vegetables, but now she loves them.','use to like'],
      ['We ___ (go) camping every summer.','used to go'],
      ['He ___ (have) long hair.','used to have'],
      ['I\'m ___ to getting up early — it\'s no problem for me.','used'],
      ['It took me a month to get ___ to the cold weather.','used']]},

{ id:'present-future', title:'Present tenses for the future',
  explain:`<p><b>Present continuous</b> = plans you have <b>arranged</b> (with a time, people, tickets):</p>
  <p><i>I'm meeting Sarah tomorrow at six.</i></p>
  <p><b>Present simple</b> = <b>timetables</b>, programmes:</p>
  <p><i>The train leaves at 7.45. The film starts at eight.</i></p>`,
  ex:[['I ___ (meet) Sarah tomorrow at six. We arranged it last week.','am meeting'],
      ['The train ___ (leave) at 7.45.','leaves'],
      ['What ___ (you / do) this weekend?','are you doing'],
      ['We ___ (fly) to Rome on Friday — the tickets are booked.','are flying'],
      ['The film ___ (start) at eight tonight.','starts'],
      ['I ___ (not / work) next Monday. It\'s a holiday.','am not working'],
      ['What time ___ (the concert / finish)?','does the concert finish'],
      ['She ___ (get) married in June.','is getting']]},

{ id:'going-to', title:'going to',
  explain:`<p><b>am / is / are going to + verb</b></p>
  <ul><li>something you have <b>already decided</b>: <i>I'm going to buy a new laptop.</i></li>
  <li>something you can <b>see coming</b> now: <i>Look at those clouds. It's going to rain.</i></li></ul>
  <p class="tip"><b>was going to</b> = planned but didn't happen: <i>I was going to call you, but I forgot.</i></p>`,
  ex:[['I ___ (buy) a new laptop. I\'ve decided.','am going to buy'],
      ['Look at those clouds. It ___ (rain).','is going to rain'],
      ['What ___ (you / cook) tonight?','are you going to cook'],
      ['We ___ (not / tell) anyone.','are not going to tell'],
      ['She ___ (have) a baby in May.','is going to have'],
      ['Watch out! You ___ (fall)!','are going to fall'],
      ['I ___ (call) you, but I forgot.','was going to call'],
      ['They ___ (move) to Canada next year.','are going to move']]},

{ id:'will', title:'will and shall',
  explain:`<p><b>will + verb</b> (short: <i>'ll</i>, negative: <i>won't</i>)</p>
  <ul><li>a decision made <b>now</b>: <i>It's cold — I'll close the window.</i></li>
  <li>offers, promises: <i>I'll help you. I won't be late, I promise.</i></li>
  <li>predictions/opinions: <i>I think she'll pass. I'm sure you'll love it.</i></li></ul>
  <p class="tip"><b>Shall I…? / Shall we…?</b> = offers and suggestions: <i>Shall I open the door?</i></p>`,
  ex:[['It\'s cold. I ___ (close) the window.','will close'],
      ['Don\'t worry, I ___ (help) you.','will help'],
      ['I promise I ___ (not / be) late.','will not be'],
      ['I think she ___ (pass) the exam.','will pass'],
      ['___ I open the door for you?','shall'],
      ['The car ___ (not / start). I think the battery is dead.','will not start'],
      ['I\'m sure you ___ (love) this place.','will love'],
      ['I don\'t think it ___ (be) difficult.','will be']]},

{ id:'will-vs-going', title:'will or going to?',
  explain:`<table class="cmp"><tr><th>will</th><th>going to</th></tr>
  <tr><td>deciding <b>now</b>, at the moment of speaking</td><td>decided <b>before</b></td></tr>
  <tr><td><i>"We've got no milk." "I'll get some."</i></td><td><i>"Why the coat?" "I'm going to go for a walk."</i></td></tr>
  <tr><td>opinion: <i>I think it'll be fine.</i></td><td>evidence now: <i>Hurry! We're going to miss the bus!</i></td></tr></table>`,
  ex:[['"We\'ve run out of milk." "Oh, I ___ (get) some."','will get'],
      ['"Why are you putting on your coat?" "I ___ (go) for a walk."','am going to go','am going'],
      ['"The phone\'s ringing." "I ___ (answer) it."','will answer'],
      ['I\'ve made up my mind. I ___ (study) medicine.','am going to study'],
      ['Hurry up! We ___ (miss) the bus!','are going to miss'],
      ['"What would you like?" "I ___ (have) the fish, please."','will have'],
      ['Maybe I ___ (see) you later.','will see'],
      ['He\'s saved lots of money. He ___ (buy) a car.','is going to buy']]},

{ id:'when-if', title:'when / if + present for the future',
  explain:`<p>After <b>when, if, as soon as, until, before, after</b> we use the <b>present</b>, even for the future:</p>
  <p><i>I'll call you when I <b>arrive</b>.</i> (not <s>when I will arrive</s>)</p>
  <p><i>If it <b>rains</b>, we'll stay at home.</i></p>
  <p class="tip"><b>will</b> goes in the other part of the sentence.</p>`,
  ex:[['I\'ll call you when I ___ (arrive).','arrive','get there'],
      ['If it ___ (rain), we\'ll stay at home.','rains'],
      ['Wait here until I ___ (come) back.','come'],
      ['She\'ll be happy when she ___ (hear) the news.','hears'],
      ['If you ___ (not / hurry), you\'ll be late.','do not hurry'],
      ['I\'ll tell him as soon as I ___ (see) him.','see'],
      ['Before you ___ (go), turn off the lights.','go'],
      ['If I see Tom, I ___ (give) him your message.','will give']]},

{ id:'can-could', title:'can, could and be able to',
  explain:`<p><b>can</b> (now) · <b>could</b> (past ability, general): <i>I could swim when I was five.</i></p>
  <p><b>be able to</b> for other forms: <i>I haven't been able to sleep. Will you be able to come?</i></p>
  <p class="tip">For <b>one specific success</b> in the past use <b>was able to / managed to</b>, not <i>could</i>: <i>Everyone was able to escape.</i> Negative <b>couldn't</b> is fine always.</p>`,
  ex:[['I ___ swim when I was five.','could','was able to'],
      ['I haven\'t ___ (sleep) well lately.','been able to sleep'],
      ['The fire spread fast, but everyone ___ (escape).','was able to escape','managed to escape'],
      ['Will you ___ (come) tomorrow?','be able to come'],
      ['___ you speak French?','can'],
      ['I looked everywhere, but I ___ find my keys.','could not','was not able to'],
      ['One day I\'d like to ___ (play) the guitar.','be able to play'],
      ['We ___ see the sea from our room. It was lovely.','could']]},

{ id:'must-cant', title:'must and can\'t — being sure',
  explain:`<p><b>must</b> = I'm sure it's true · <b>can't</b> = I'm sure it's not true</p>
  <p><i>You've worked all day — you must be tired. He's just eaten — he can't be hungry.</i></p>
  <p>About the past: <b>must have / can't have + past participle</b></p>
  <p><i>The lights are off. They must have gone out. She can't have seen me.</i></p>`,
  ex:[['You\'ve been working all day. You ___ be tired.','must'],
      ['He\'s just eaten. He ___ be hungry already.','cannot'],
      ['The lights are off. They ___ have gone out.','must'],
      ['She ___ have seen me — she didn\'t say hello.','cannot','could not'],
      ['That ___ be Tom at the door — he said he\'d come at six.','must'],
      ['You ___ be serious! That\'s crazy.','cannot'],
      ['I can\'t find my phone. I ___ have left it at work.','must'],
      ['He ___ have heard the alarm — he slept through it.','cannot','could not']]},

{ id:'may-might', title:'may and might',
  explain:`<p><b>may / might + verb</b> = perhaps: <i>Take an umbrella. It might rain.</i></p>
  <p>Past: <b>may / might have + past participle</b>: <i>He didn't answer. He might have been asleep.</i></p>
  <p>Negative: <i>I might not go. She may not have got my message.</i></p>
  <p class="tip"><b>might as well</b> = there's no better option: <i>We might as well walk.</i></p>`,
  ex:[['Take an umbrella. It ___ rain later.','might','may','could'],
      ['I\'m not sure where Kim is. She ___ be in the garden.','might','may','could'],
      ['He didn\'t answer. He ___ have been asleep.','might','may','could'],
      ['I ___ not go to the party — I\'m very tired.','might','may'],
      ['We ___ as well walk — the next bus is in an hour.','might','may'],
      ['Don\'t touch it — you ___ break it.','might','may','could'],
      ['She ___ not have got my message.','might','may'],
      ['Ask Leo. He ___ know the answer.','might','may','could']]},

{ id:'have-to-must', title:'have to, must, mustn\'t, don\'t have to',
  explain:`<p><b>have to / must</b> = it's necessary. Past: <b>had to</b>.</p>
  <p><b>mustn't</b> = don't do it! <i>You mustn't smoke here.</i></p>
  <p><b>don't have to</b> = it's not necessary (but you can): <i>You don't have to come.</i></p>
  <p class="tip">Questions: <i>Does she have to work on Saturdays?</i></p>`,
  ex:[['You ___ smoke here. It\'s not allowed.','must not'],
      ['You ___ come if you don\'t want to.','do not have to','do not need to','need not'],
      ['I ___ wear glasses for reading.','have to'],
      ['Yesterday we ___ wait two hours.','had to'],
      ['Does she ___ work on Saturdays?','have to'],
      ['It\'s free — you ___ pay.','do not have to','do not need to','need not'],
      ['I ___ remember to call Mum tonight.','must','have to'],
      ['Children ___ play with matches.','must not']]},

{ id:'should', title:'should',
  explain:`<p><b>should + verb</b> = it's a good idea / the right thing: <i>You look tired. You should rest.</i></p>
  <p>It's expected: <i>She should be here by now.</i></p>
  <p><b>should have + past participle</b> = it was a good idea, but you didn't do it: <i>I should have listened to you.</i></p>
  <p><b>shouldn't have</b> = you did it, but it was wrong: <i>You shouldn't have told him.</i></p>`,
  ex:[['You look tired. You ___ go to bed.','should'],
      ['You ___ eat so much sugar.','should not'],
      ['I ___ have listened to you. I\'m sorry.','should'],
      ['We missed a great party. We ___ have gone.','should'],
      ['She\'s late. She ___ be here by now.','should'],
      ['You ___ have told him — it was a secret!','should not'],
      ['Do you think I ___ apply for the job?','should'],
      ['It\'s a short trip. It ___ take long.','should not']]},

{ id:'if-1-2', title:'if I do… and if I did…',
  explain:`<p><b>Real possibility</b>: if + present, will + verb</p>
  <p><i>If it's sunny tomorrow, we'll go to the beach.</i></p>
  <p><b>Imaginary / unlikely</b>: if + past, would + verb</p>
  <p><i>If I had more money, I'd travel the world.</i> (I don't have it)</p>
  <p class="tip"><i>If I were you, I wouldn't…</i> — no <i>would</i> after <i>if</i>.</p>`,
  ex:[['If it\'s sunny tomorrow, we ___ (go) to the beach.','will go'],
      ['If I ___ (have) more money, I\'d travel the world.','had'],
      ['If I were you, I ___ (not / buy) it.','would not buy'],
      ['What ___ (you / do) if you won the lottery?','would you do'],
      ['If you heat ice, it ___ (melt).','melts'],
      ['I\'d help you if I ___ (can).','could'],
      ['If she ___ (study) harder, she would pass.','studied'],
      ['If I ___ (see) him tomorrow, I\'ll tell him.','see']]},

{ id:'if-3', title:'if I had known…',
  explain:`<p>Imagining a <b>different past</b>: if + had + past participle, would have + past participle</p>
  <p><i>If I had known, I would have come earlier.</i> (but I didn't know)</p>
  <p><i>We wouldn't have got lost if we'd taken a map.</i></p>
  <p class="tip"><i>'d</i> can be <i>had</i> or <i>would</i>: <i>If I'd seen you, I'd have said hello.</i></p>`,
  ex:[['If I had known, I ___ (come) earlier.','would have come'],
      ['If she ___ (leave) earlier, she wouldn\'t have missed the train.','had left'],
      ['We ___ (not / get) lost if we had taken a map.','would not have got','would not have gotten'],
      ['If you ___ (tell) me, I would have helped.','had told'],
      ['He would have won if he ___ (not / fall).','had not fallen'],
      ['If it ___ (not / rain), we would have gone out.','had not rained'],
      ['I ___ (call) you if I\'d had your number.','would have called'],
      ['If they had invited me, I ___ (go).','would have gone']]},

{ id:'wish', title:'wish and hope',
  explain:`<ul><li>regret about <b>now</b>: wish + past — <i>I wish I knew the answer.</i></li>
  <li>regret about the <b>past</b>: wish + had done — <i>I wish I hadn't eaten so much.</i></li>
  <li>complaint / want a change: wish + would — <i>I wish you would stop shouting!</i></li></ul>
  <p class="tip"><b>hope</b> for real future possibilities: <i>I hope you have a great time.</i></p>`,
  ex:[['I wish I ___ (know) the answer.','knew'],
      ['I wish I ___ (not / eat) so much last night.','had not eaten'],
      ['I wish you ___ (stop) shouting!','would stop'],
      ['I wish I ___ (can) speak Chinese.','could'],
      ['I wish it ___ (be) summer.','was','were'],
      ['I wish I ___ (study) harder at school.','had studied'],
      ['I hope you ___ (have) a great time.','have'],
      ['If only I ___ (have) more time!','had']]},

{ id:'passive', title:'The passive',
  explain:`<p><b>Form:</b> be + past participle</p>
  <p>We use it when <b>what happens</b> matters more than <b>who does it</b>:</p>
  <p><i>This bridge was built in 1890. English is spoken everywhere. My bike was stolen.</i></p>
  <p>Other forms: <i>is being built · has been published · must be finished</i></p>`,
  ex:[['This bridge ___ (build) in 1890.','was built'],
      ['English ___ (speak) all over the world.','is spoken'],
      ['My bike ___ (steal) last night.','was stolen'],
      ['The room ___ (clean) every day.','is cleaned'],
      ['The letter ___ (send) yesterday.','was sent'],
      ['A new hospital ___ (build) at the moment.','is being built'],
      ['The results ___ (just / publish).','have just been published'],
      ['The work must ___ (finish) by Friday.','be finished']]},

{ id:'reported', title:'Reported speech',
  explain:`<p>When we report what someone said, the verb usually moves <b>one step back</b>:</p>
  <p>am/is → was · can → could · will → would · live → lived · have lost → had lost</p>
  <p><i>"I'm tired." → She said she was tired.</i></p>
  <p>Orders: <i>told me (not) to…</i> · Questions: <i>asked where I worked / if I was ready</i> (no question word order)</p>`,
  ex:[['"I\'m tired." → She said she ___ tired.','was'],
      ['"I can\'t come." → He said he ___ come.','could not'],
      ['"I\'ll call you." → She said she ___ call me.','would'],
      ['"We live in Rome." → They said they ___ in Rome.','lived'],
      ['"I\'ve lost my phone." → He said he ___ his phone.','had lost'],
      ['"Don\'t be late." → She told me ___ be late.','not to'],
      ['"Where do you work?" → He asked me where I ___.','worked'],
      ['"Are you ready?" → She asked ___ I was ready.','if','whether']]},

{ id:'questions', title:'Questions and question tags',
  explain:`<p>Present/past simple questions need <b>do / does / did</b>: <i>Where do you live? What did you do?</i></p>
  <p>But not when <i>who/what</i> is the subject: <i>Who made this cake?</i></p>
  <p>Inside another sentence, normal word order: <i>Do you know where the station <b>is</b>?</i></p>
  <p>Question tags: positive → negative tag, negative → positive tag: <i>You're Spanish, aren't you? She doesn't eat fish, does she?</i></p>`,
  ex:[['Where ___ you live?','do'],
      ['What time ___ the film start?','does'],
      ['Who ___ (make) this cake? It\'s delicious!','made'],
      ['What ___ you do last night?','did'],
      ['Do you know where the station ___?','is'],
      ['Can you tell me what time it ___?','is'],
      ['You\'re from Spain, ___ you?','are not'],
      ['She doesn\'t like fish, ___ she?','does']]},

{ id:'ing-to', title:'Verb + -ing or verb + to…',
  explain:`<p><b>+ -ing</b>: enjoy, mind, finish, give up, avoid, suggest, can't help, look forward to</p>
  <p><i>I enjoy reading. Would you mind opening the window?</i></p>
  <p><b>+ to…</b>: decide, hope, want, plan, afford, promise, refuse, manage</p>
  <p><i>She decided to leave. We can't afford to buy a house.</i></p>
  <p class="tip"><b>remember to do</b> (don't forget) · <b>remember doing</b> (memory of the past)</p>`,
  ex:[['I enjoy ___ (read).','reading'],
      ['She decided ___ (leave).','to leave'],
      ['Would you mind ___ (open) the window?','opening'],
      ['I hope ___ (see) you soon.','to see'],
      ['He gave up ___ (smoke).','smoking'],
      ['We can\'t afford ___ (buy) a house.','to buy'],
      ['I\'m looking forward to ___ (meet) you.','meeting'],
      ['Remember ___ (lock) the door when you leave.','to lock']]},

{ id:'articles', title:'a / an / the / no article',
  explain:`<p><b>a / an</b> = one of many, first mention, jobs: <i>an elephant, She's a doctor.</i></p>
  <p><b>the</b> = we know which one, only one: <i>Close the door. The sun is hot. The longest river.</i></p>
  <p><b>no article</b> = things in general: <i>I love music. Children need sleep.</i></p>
  <p class="tip">In this exercise write <b>-</b> (a dash) for no article.</p>`,
  ex:[['I saw ___ elephant at the zoo.','an'],
      ['___ sun is very hot today.','the'],
      ['She\'s ___ doctor.','a'],
      ['I love ___ music. (in general)','-'],
      ['Can you close ___ door, please?','the'],
      ['He plays tennis twice ___ week.','a'],
      ['___ children need a lot of sleep. (in general)','-'],
      ['What\'s ___ longest river in the world?','the']]},

{ id:'at-on-in', title:'at / on / in (time)',
  explain:`<p><b>at</b> + clock times and points: <i>at 7 o'clock, at night, at the weekend, at Christmas</i></p>
  <p><b>on</b> + days and dates: <i>on Monday, on 5 May, on my birthday</i></p>
  <p><b>in</b> + longer periods: <i>in July, in 2010, in the morning, in summer</i></p>`,
  ex:[['The meeting starts ___ 7 o\'clock.','at'],
      ['I\'ll see you ___ Monday.','on'],
      ['We\'re going on holiday ___ July.','in'],
      ['She was born ___ 2010.','in'],
      ['What are you doing ___ the weekend?','at','on'],
      ['We had a party ___ my birthday.','on'],
      ['I can\'t sleep ___ night.','at'],
      ['I work best ___ the morning.','in']]},

{ id:'comparison', title:'Comparatives and superlatives',
  explain:`<p>Short words: <i>cold → colder → the coldest</i> · <i>heavy → heavier → the heaviest</i></p>
  <p>Long words: <i>interesting → more interesting → the most interesting</i></p>
  <p>Irregular: <i>good → better → best · bad → worse → worst</i></p>
  <p><b>as … as</b>: <i>It's not as expensive as I thought.</i> · <b>the more …, the …</b>: <i>The more you practise, the better you get.</i></p>`,
  ex:[['My bag is ___ (heavy) than yours.','heavier'],
      ['This is the ___ (good) pizza in town.','best'],
      ['Today is ___ (cold) than yesterday.','colder'],
      ['This book is ___ (interesting) than the film.','more interesting'],
      ['She\'s the ___ (tall) girl in the class.','tallest'],
      ['It\'s not as ___ (expensive) as I thought.','expensive'],
      ['The ___ you practise, the better you get.','more'],
      ['That was the ___ (bad) day of my life.','worst']]}
];
