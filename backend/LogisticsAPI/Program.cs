using System.Text;
using LogisticsAPI.Models;
using LogisticsAPI.Services;
using LogisticsAPI.Services.Observers;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using MongoDB.Driver;

var builder = WebApplication.CreateBuilder(args);

// MongoDB Configuration
var mongoSettings = builder.Configuration.GetSection("MongoDbSettings").Get<MongoDbSettings>()!;
var mongoClient = new MongoClient(mongoSettings.ConnectionString);
var mongoDatabase = mongoClient.GetDatabase(mongoSettings.DatabaseName);
builder.Services.AddSingleton<IMongoDatabase>(mongoDatabase);

// JWT Configuration
var jwtSettings = builder.Configuration.GetSection("JwtSettings").Get<JwtSettings>()!;
builder.Services.Configure<JwtSettings>(builder.Configuration.GetSection("JwtSettings"));

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwtSettings.Issuer,
            ValidAudience = jwtSettings.Audience,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSettings.Secret))
        };
    });

builder.Services.AddAuthorization();

// Observer Pattern - Event system
var eventManager = new EventManager();
var auditObserver = new AuditObserver(mongoDatabase);
var notificationObserver = new NotificationObserver(
    LoggerFactory.Create(b => b.AddConsole()).CreateLogger<NotificationObserver>());

eventManager.SubscribeAll(auditObserver);    // Audit logs all events
eventManager.Subscribe(EventType.ShipmentDelayed, notificationObserver);
eventManager.Subscribe(EventType.LowStockAlert, notificationObserver);
eventManager.Subscribe(EventType.ShipmentDelivered, notificationObserver);

builder.Services.AddSingleton(eventManager);

// Register Services
builder.Services.AddSingleton<AuthService>();
builder.Services.AddSingleton<WarehouseService>();
builder.Services.AddSingleton<InventoryService>();
builder.Services.AddSingleton<ShipmentService>();
builder.Services.AddSingleton<DashboardService>();
builder.Services.AddSingleton<AuditLogService>();

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// CORS for React frontend
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins("http://localhost:5173", "http://localhost:3000")
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors("AllowFrontend");
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();
