/** data/games-who-said-it.js
 * -------------------------------------------------------------
 * Extraits du corpus pour « Who said it? » (jeux.html).
 * Uniquement des citations reprises de la thèse, avec leur attribution.
 *   left / node / right : contexte gauche, mot-pivot (affiché en évidence), contexte droit
 *                         (une ponctuation en tête de right est collée au pivot)
 *   president           : "Bush" | "Obama" | "Trump"
 *   date                : date du discours (AAAA-MM-JJ), affichée après la réponse ; facultative
 * Sources : chapitres 3, 4 et 6 (exemples numérotés) ; les deux derniers viennent
 * de src/thesis-summary.json (date non renseignée).
 * -------------------------------------------------------------
 */

export const QUOTES = [
    { left: "Thousands of dangerous killers, schooled in the methods of murder, often supported by outlaw regimes, are now spread throughout the world like ticking", node: "timebombs", right: ", set to go off without warning.", president: "Bush", date: "2002-01-29" },
    { left: "If the Middle East remains a place where freedom does not flourish, it will remain a place of stagnation and anger and", node: "violence", right: " for export.", president: "Bush", date: "2003-11-19" },
    { left: "declared that terrorism is a", node: "disease", right: " and that Islam prohibits killing innocent civilians.", president: "Bush", date: "2001-11-10" },
    { left: "And we’re running these", node: "terrorists", right: " down, one by one.", president: "Bush", date: "2003-01-22" },
    { left: "And if you’re interested in fighting", node: "evil", right: ", do some good.", president: "Bush", date: "2002-02-08" },
    { left: "A faraway evil became a present", node: "danger", right: ".", president: "Bush", date: "2001-12-11" },
    { left: "We will fight terror and those who sponsor it, to save our children from a future of", node: "fear", right: ".", president: "Bush", date: "2001-12-11" },
    { left: "Some are skeptical that the war on", node: "terror", right: " is really a war at all.", president: "Bush", date: "2004-04-19" },
    { left: "", node: "Terror", right: ", unanswered, can not only bring down buildings, it can threaten the stability of legitimate governments.", president: "Bush", date: "2001-09-20" },
    { left: "A nation that once knew only the", node: "terror", right: " of the Taliban is now seeing a rebirth of freedom", president: "Bush", date: "2005-05-21" },
    { left: "our institutions of Government had failed to imagine the", node: "horror", right: " of that day.", president: "Bush", date: "2004-07-31" },
    { left: "leaving before the job was done, which I would call", node: "defeat", right: "", president: "Bush", date: "2007-04-04" },
    { left: "there has to be a common effort to extract this", node: "cancer", right: " so that it does not spread.", president: "Obama", date: "2014-08-20" },
    { left: "divisive and deceptive efforts to feed people’s lingering", node: "fear", right: " for political and ideological gain.", president: "Obama", date: "2009-10-10" },
    { left: "Today, too many people in the Americas live in", node: "fear", right: ".", president: "Obama", date: "2009-04-17" },
    { left: "And those changes that are taking place are", node: "scary", right: ".", president: "Obama", date: "2011-09-25" },
    { left: "And a lot of the news has been", node: "scary", right: " to people and understandably so.", president: "Obama", date: "2014-10-10" },
    { left: "They’re a generation that came of age amidst the", node: "horrors", right: " of 9/11 and Katrina", president: "Obama", date: "2009-04-21" },
    { left: "there’s a certain irony about the beauty of the landscape and the", node: "horror", right: " that took place here.", president: "Obama", date: "2009-06-05" },
    { left: "Ten days ago, the world watched in", node: "horror", right: " as men, women and children were massacred in Syria", president: "Obama", date: "2013-08-31" },
    { left: "This resolution reflects our core objective to", node: "destroy", right: " ISIL.", president: "Obama", date: "2015-02-11" },
    { left: "do not deserve to live under the shadow of a", node: "tyrant", right: " or terrorists.", president: "Obama", date: "2014-08-20" },
    { left: "They wanna disarm law-abiding citizens and dismantle our police forces while freeing", node: "vicious", right: " MS-13 gang members.", president: "Trump", date: "2020-06-20" },
    { left: "our Ambassador and his staff were left helpless to die at the hands of", node: "savage", right: " killers.", president: "Trump", date: "2016-07-21" },
    { left: "Democrat immigration policies are destroying innocent lives and spilling very innocent", node: "blood", right: ".", president: "Trump", date: "2018-08-24" },
    { left: "Working with our allies, we will eradicate this", node: "evil", right: " from the face of the Earth.", president: "Trump", date: "2017-02-24" },
    { left: "Releasing violent criminals and aliens to", node: "terrorize", right: " innocent Kentucky families.", president: "Trump", date: "2019-11-04" },
    { left: "I mean murderers,", node: "rapists", right: ", and some other things.", president: "Trump", date: "2020-02-10" },
    { left: "This new", node: "wave", right: " of antiborders, anti-law enforcement extremism", president: "Trump", date: "2018-08-20" },
    { left: "that filthy, disgusting, horrible", node: "swamp", right: " and we’re cleaning it up.", president: "Trump", date: "2019-12-10" },
    { left: "has been spared this", node: "plague", right: " of drug addiction", president: "Trump", date: "2017-10-26" },
    { left: "It’s a left-wing", node: "war", right: " on cops.", president: "Trump", date: "2020-08-14" },
    { left: "They stared down", node: "danger", right: ", raced down alleys, chased down criminals, kicked down doors, and faced down evil.", president: "Trump", date: "2018-05-15" },
    { left: "The goal of cancel culture is to make decent Americans live in", node: "fear", right: " of being fired, expelled, shamed, humiliated", president: "Trump", date: "2020-08-27" },
    { left: "New York City has witnessed the", node: "horrors", right: " that result from putting extreme left politicians into power.", president: "Trump", date: "2020-08-14" },
    { left: "Even beautiful babies were cruelly", node: "murdered", right: " in this very barbaric attack.", president: "Trump", date: "2017-04-06" },
    { left: "we’ll continue to disrupt the", node: "flows", right: " of weapons of mass destruction", president: "Bush" },
    { left: "the corruption that", node: "plagues", right: " the world like a cancer", president: "Obama" },
];
