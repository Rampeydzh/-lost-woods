import test from 'node:test';
import assert from 'node:assert/strict';
import { CAMPAIGN_STEPS, getCampaignStep, isCampaignCodeCorrect } from '../src/cyberpunk-campaign.js';

test('NOVA-9 campaign is a long, ordered story with a meaningful final choice', () => {
  assert.ok(CAMPAIGN_STEPS.length >= 20, 'campaign has enough sequential objectives for a 30+ minute playthrough');
  assert.equal(new Set(CAMPAIGN_STEPS.map(step => step.id)).size, CAMPAIGN_STEPS.length, 'every objective id is unique');
  assert.equal(CAMPAIGN_STEPS.at(-1).kind, 'choice', 'the last chapter offers a player decision');
  assert.ok(CAMPAIGN_STEPS.filter(step => step.kind === 'hack').length >= 5, 'multiple access puzzles are included');
  assert.ok(CAMPAIGN_STEPS.filter(step => step.kind === 'talk').length >= 5, 'the plot includes character conversations');
  assert.ok(CAMPAIGN_STEPS.filter(step => step.kind === 'scan').length >= 5, 'the plot includes collectible memory fragments');
  for (const step of CAMPAIGN_STEPS) {
    assert.ok(step.x >= -230 && step.x <= 230 && step.z >= -230 && step.z <= 230, step.id + ' stays inside the city');
    assert.ok(step.title && step.story && step.label, step.id + ' has story and interaction text');
  }
});

test('story code locks accept only their own code', () => {
  const locks = CAMPAIGN_STEPS.filter(step => step.kind === 'hack');
  assert.ok(locks.length >= 5);
  for (const lock of locks) {
    assert.equal(isCampaignCodeCorrect(lock, lock.code), true, lock.id + ' accepts its code');
    assert.equal(isCampaignCodeCorrect(lock, '0000'), lock.code === '0000', lock.id + ' rejects an unrelated code');
  }
  assert.equal(isCampaignCodeCorrect(CAMPAIGN_STEPS[0], '0000'), false);
  assert.equal(getCampaignStep(0).id, CAMPAIGN_STEPS[0].id);
  assert.equal(getCampaignStep(999), CAMPAIGN_STEPS.at(-1));
});
