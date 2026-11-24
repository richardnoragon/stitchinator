// Legacy feature suites address controls directly. Route those actions through
// the same reveal adapter used by Help; studio-browser separately tests task buttons.
function withStudioNavigation(page) {
  const actions=new Set(['click','dblclick','fill','check','uncheck','selectOption','setInputFiles','press','focus','screenshot','hover','dragTo']);
  const factories=new Set(['locator','getByRole','getByText','getByLabel','getByPlaceholder','filter','first','last','nth']);
  function wrap(locator) {
    return new Proxy(locator,{get(target,key){
      const value=Reflect.get(target,key);
      if(typeof value!=='function')return value;
      if(factories.has(key))return (...args)=>{if(key==='getByRole')args[1]={includeHidden:true,...args[1]};return wrap(value.apply(target,args));};
      if(actions.has(key))return async(...args)=>{
        await target.first().waitFor({state:'attached'});
        await target.first().evaluate(el=>document.dispatchEvent(new CustomEvent('studio-reveal',{detail:el})));
        return value.apply(target,args);
      };
      return value.bind(target);
    }});
  }
  for(const name of ['locator','getByRole','getByText','getByLabel','getByPlaceholder']) {
    const original=page[name].bind(page);page[name]=(...args)=>{if(name==='getByRole')args[1]={includeHidden:true,...args[1]};return wrap(original(...args));};
  }
  const originalWait=page.waitForSelector.bind(page);
  page.waitForSelector=async(selector,options={})=>{
    if(!options.state||options.state==='visible'){
      await originalWait(selector,{...options,state:'attached'});
      await page.locator(selector).first().evaluate(el=>document.dispatchEvent(new CustomEvent('studio-reveal',{detail:el})));
    }
    return originalWait(selector,options);
  };
}
module.exports={withStudioNavigation};
