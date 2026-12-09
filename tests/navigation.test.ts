import {test} from 'node:test';
import assert from 'node:assert/strict';
import {overviewDestination,pageHref,pageLabel,navigationFor} from '../src/lib/navigation';
const workspaces=[{id:'personal',type:'personal' as const},{id:'company',type:'business' as const}];
test('overview opens the selected workspace dashboard, never the landing page',()=>{
 assert.deepEqual(overviewDestination(workspaces,'company'),{href:'/business/overview',workspaceId:'company'});
 assert.equal(overviewDestination(workspaces,'personal').href,'/personal/overview');
 assert.equal(overviewDestination(workspaces,'inaccessible-workspace').href,'/personal/overview');
 assert.equal(overviewDestination([],null).href,'/onboarding');
 assert.equal(pageHref('personal','Overview'),'/personal/overview');
 assert.equal(pageHref('business','Overview'),'/business/overview');
});
test('both workspaces use the same market and assistant vocabulary with valid research routes',()=>{
 assert.equal(pageLabel('Markets'),pageLabel('Market intelligence'));
 assert.equal(pageLabel('AI finance'),pageLabel('Ask Moneta'));
 for(const mode of ['personal','business'] as const){
  assert.ok(navigationFor(mode).some(item=>item.name==='Research'&&item.slug==='research'));
  assert.equal(pageHref(mode,'Research'),`/${mode}/research`);
 }
});
