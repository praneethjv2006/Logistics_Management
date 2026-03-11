namespace LogisticsAPI.Services.Observers;

// Observer Pattern - Event Manager (Subject)
public class EventManager
{
    private readonly Dictionary<EventType, List<IEventObserver>> _observers = new();
    private readonly List<IEventObserver> _globalObservers = new();

    public void Subscribe(EventType eventType, IEventObserver observer)
    {
        if (!_observers.ContainsKey(eventType))
            _observers[eventType] = new List<IEventObserver>();
        _observers[eventType].Add(observer);
    }

    public void SubscribeAll(IEventObserver observer)
    {
        _globalObservers.Add(observer);
    }

    public void Unsubscribe(EventType eventType, IEventObserver observer)
    {
        if (_observers.ContainsKey(eventType))
            _observers[eventType].Remove(observer);
    }

    public async Task NotifyAsync(SystemEvent systemEvent)
    {
        // Notify global observers
        foreach (var observer in _globalObservers)
        {
            await observer.OnEventAsync(systemEvent);
        }

        // Notify event-specific observers
        if (_observers.ContainsKey(systemEvent.Type))
        {
            foreach (var observer in _observers[systemEvent.Type])
            {
                await observer.OnEventAsync(systemEvent);
            }
        }
    }
}
