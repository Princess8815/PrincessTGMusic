// Research submissions have their own routing; checkout stays independently sandboxed.
export const SURVEY_LIVE_ORIGINS=Object.freeze(["https://princesstgcreations.pages.dev","https://princesstg-creations.com"]);
export const SURVEY_LIVE_PAGE=SURVEY_LIVE_ORIGINS[0]+"/pages/survey-transgender-attitudes.html";
export function surveyEndpoint(origin){
 const live=SURVEY_LIVE_ORIGINS.includes(origin);
 return {live,url:"https://princesstg-cd-store"+(live?"-live":"")+".transgirl1991.workers.dev/surveys/submit"};
}
